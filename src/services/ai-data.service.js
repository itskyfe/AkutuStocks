
const pool = require('../config/db');

const TIME_ZONE = 'Asia/Jakarta';
const MAX_DATA_ROWS = 30;

function normalize(value) {
  return String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function getSimilarity(question, candidate) {
  const q = normalize(question);
  const c = normalize(candidate);

  if (!q || !c) return 0;
  if (q.includes(c)) return 1;

  const words = c.split(' ').filter(Boolean);
  if (!words.length) return 0;

  return words.filter((word) => q.includes(word)).length / words.length;
}

async function resolveEntities(question) {
  const [productsResult, warehousesResult] = await Promise.all([
    pool.query(
      `SELECT code, name, category
       FROM products
       WHERE deleted_at IS NULL`
    ),
    pool.query(`SELECT code, name FROM warehouses`),
  ]);

  const normalizedQuestion = normalize(question);

  const products = productsResult.rows
    .map((product) => {
      const codeMatch = normalizedQuestion.includes(normalize(product.code));
      const nameScore = getSimilarity(question, product.name);

      return { ...product, score: codeMatch ? 1 : nameScore };
    })
    .filter((product) => product.score >= 0.5)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);

  const warehouses = warehousesResult.rows
    .map((warehouse) => {
      const code = normalize(warehouse.code);
      const name = normalize(warehouse.name);
      const number = code.replace(/[^0-9]/g, '');

      const aliases = [
        code,
        name,
        number ? `gudang ${number}` : '',
        number ? `gdg ${number}` : '',
        number ? `gd ${number}` : '',
      ].filter(Boolean);

      const positions = aliases
        .map((alias) => normalizedQuestion.indexOf(alias))
        .filter((position) => position >= 0);

      return {
        ...warehouse,
        position: positions.length ? Math.min(...positions) : -1,
      };
    })
    .filter((warehouse) => warehouse.position >= 0)
    .sort((a, b) => a.position - b.position);

  const categories = [
    ...new Set(
      productsResult.rows.map((product) => product.category).filter(Boolean)
    ),
  ];

  const category = categories.find((item) =>
    normalizedQuestion.includes(normalize(item))
  );

  return {
    products,
    warehouses,
    category: category || null,
  };
}

function applyUserScope(conditions, values, user, column) {
  if (user.role === 'staff') {
    values.push(user.id);
    conditions.push(`${column} = $${values.length}::uuid`);
  }
}

async function getStockData(entities, question) {
  const { products, warehouses, category } = entities;
  const normalizedQuestion = normalize(question);

  const asksTotal =
    /\b(total|keseluruhan|jumlah keseluruhan)\b/.test(
      normalizedQuestion
    );

  const conditions = ['p.deleted_at IS NULL'];
  const values = [];

  if (products.length) {
    values.push(products.map((product) => product.code));
    conditions.push(`p.code = ANY($${values.length})`);
  }

  if (warehouses.length) {
    values.push(warehouses.map((warehouse) => warehouse.code));
    conditions.push(`w.code = ANY($${values.length})`);
  }

  if (category) {
    values.push(category);
    conditions.push(`p.category = $${values.length}`);
  }

  if (asksTotal) {
    const result = await pool.query(
      `SELECT
         COALESCE(SUM(s.quantity), 0)::int AS total_stok,
         COUNT(*)::int AS jumlah_baris
       FROM stocks s
       JOIN products p ON p.id = s.product_id
       JOIN warehouses w ON w.id = s.warehouse_id
       WHERE ${conditions.join(' AND ')}`,
      values
    );

    return [{
      total_stok: result.rows[0].total_stok,
      jumlah_baris: result.rows[0].jumlah_baris,
    }];
  }

  const result = await pool.query(
    `SELECT
       p.name AS barang,
       w.name AS gudang,
       s.quantity AS stok,
       p.category AS kategori
     FROM stocks s
     JOIN products p ON p.id = s.product_id
     JOIN warehouses w ON w.id = s.warehouse_id
     WHERE ${conditions.join(' AND ')}
     ORDER BY p.name ASC, w.name ASC
     LIMIT ${MAX_DATA_ROWS}`,
    values
  );

  return result.rows;
}


async function getDiscrepancyData(entities, user, question) {
  const { products, warehouses } = entities;
  const conditions = ['p.deleted_at IS NULL'];
  const values = [];

  if (products.length) {
    values.push(products.map((product) => product.code));
    conditions.push(`p.code = ANY($${values.length})`);
  }

  if (warehouses.length) {
    values.push(warehouses.map((warehouse) => warehouse.code));
    conditions.push(`w.code = ANY($${values.length})`);
  }

  applyUserScope(conditions, values, user, 'sc.user_id');

  const normalizedQuestion = normalize(question);

  const asksUnfinished =
    normalizedQuestion.includes('belum selesai') ||
    normalizedQuestion.includes('belum ditindaklanjuti') ||
    normalizedQuestion.includes('belum selesai ditindaklanjuti') ||
    normalizedQuestion.includes('menunggu validasi') ||
    normalizedQuestion.includes('belum divalidasi');

  if (asksUnfinished || (!products.length && !warehouses.length)) {
    conditions.push(`scd.status <> 'selesai'`);
  }

  const result = await pool.query(
    `SELECT
       p.name AS barang,
       w.name AS gudang,
       sc.qty_system AS stok_tercatat,
       sc.qty_physical AS stok_fisik,
       sc.qty_physical - sc.qty_system AS selisih,
       scd.qty_recount AS hasil_hitung_ulang,
       CASE scd.status
         WHEN 'belum_dicek' THEN 'Belum dicek'
         WHEN 'sedang_dicek_ulang' THEN 'Sedang dicek ulang'
         WHEN 'menunggu_validasi' THEN 'Menunggu validasi SPV'
         WHEN 'selesai' THEN 'Selesai'
         ELSE scd.status
       END AS status,
       COALESCE(scd.note, sc.note) AS tindak_lanjut,
       TO_CHAR(sc.created_at AT TIME ZONE '${TIME_ZONE}', 'YYYY-MM-DD HH24:MI')
         AS tanggal_hitung
     FROM stock_count_discrepancies scd
     JOIN stock_counts sc ON sc.id = scd.stock_count_id
     JOIN products p ON p.id = sc.product_id
     JOIN warehouses w ON w.id = sc.warehouse_id
     WHERE ${conditions.join(' AND ')}
     ORDER BY sc.created_at DESC
     LIMIT ${MAX_DATA_ROWS}`,
    values
  );

  return result.rows;
}


async function getActivityData(entities, question, user) {
  const { products, warehouses } = entities;
  const conditions = ['p.deleted_at IS NULL'];
  const values = [];

  if (products.length) {
    values.push(products.map((product) => product.code));
    conditions.push(`p.code = ANY($${values.length})`);
  }

  if (warehouses.length) {
    values.push(warehouses.map((warehouse) => warehouse.code));
    conditions.push(`w.code = ANY($${values.length})`);
  }

  applyUserScope(conditions, values, user, 'sc.user_id');

  const normalizedQuestion = normalize(question);

  if (normalizedQuestion.includes('pindah') ||
    normalizedQuestion.includes('transfer')) {
    conditions.push(`sci.activity_type IN ('pindah_keluar', 'pindah_masuk')`);
  } else if (normalizedQuestion.includes('masuk')) {
    conditions.push(`sci.activity_type = 'masuk'`);
  } else if (normalizedQuestion.includes('keluar')) {
    conditions.push(`sci.activity_type = 'keluar'`);
  }

  const result = await pool.query(
    `WITH activity_rows AS (
       SELECT
         sc.id AS commit_id,
         sc.created_at,
         u.name AS pengguna,
         reviewer.name AS diperiksa_oleh,
         sc.status AS commit_status,
         sci.product_id,
         p.name AS barang,
         sci.activity_type,
         w.name AS gudang,
         sci.qty_before,
         sci.qty_after,
         sci.reason AS alasan
       FROM stock_commit_items sci
       JOIN stock_commits sc ON sc.id = sci.commit_id
       LEFT JOIN users u ON u.id = sc.user_id
       LEFT JOIN users reviewer ON reviewer.id = sc.reviewed_by
       JOIN products p ON p.id = sci.product_id
       JOIN warehouses w ON w.id = sci.warehouse_id
       WHERE TRUE
       ${conditions.length ? `AND ${conditions.join(' AND ')}` : ''}
     ),
     normal_activities AS (
       SELECT
         TO_CHAR(created_at AT TIME ZONE '${TIME_ZONE}', 'YYYY-MM-DD HH24:MI') AS waktu,
         pengguna,
         CASE activity_type
           WHEN 'masuk' THEN 'Barang masuk'
           WHEN 'keluar' THEN 'Barang keluar'
           WHEN 'penyesuaian' THEN 'Penyesuaian stok'
           ELSE activity_type
         END AS aktivitas,
         barang,
         gudang,
         NULL::text AS gudang_asal,
         NULL::text AS gudang_tujuan,
         qty_before AS jumlah_sebelum,
         qty_after AS jumlah_sesudah,
         alasan,
         CASE commit_status
           WHEN 'diajukan' THEN 'Menunggu validasi SPV'
           WHEN 'diterima' THEN 'Disetujui SPV'
           WHEN 'ditolak' THEN 'Ditolak SPV'
           ELSE commit_status
         END AS status,
         diperiksa_oleh
       FROM activity_rows
       WHERE activity_type NOT IN ('pindah_keluar', 'pindah_masuk')
     ),
     transfer_activities AS (
       SELECT
         TO_CHAR(MAX(created_at) AT TIME ZONE '${TIME_ZONE}', 'YYYY-MM-DD HH24:MI') AS waktu,
         MAX(pengguna) AS pengguna,
         'Pemindahan stok' AS aktivitas,
         MAX(barang) AS barang,
         NULL::text AS gudang,
         MAX(gudang) FILTER (WHERE activity_type = 'pindah_keluar') AS gudang_asal,
         MAX(gudang) FILTER (WHERE activity_type = 'pindah_masuk') AS gudang_tujuan,
         MAX(qty_before) FILTER (WHERE activity_type = 'pindah_keluar') AS jumlah_sebelum,
         MAX(qty_after) FILTER (WHERE activity_type = 'pindah_keluar') AS jumlah_sesudah,
         MAX(alasan) AS alasan,
         CASE MAX(commit_status)
           WHEN 'diajukan' THEN 'Menunggu validasi SPV'
           WHEN 'diterima' THEN 'Disetujui SPV'
           WHEN 'ditolak' THEN 'Ditolak SPV'
           ELSE MAX(commit_status)
         END AS status,
         MAX(diperiksa_oleh) AS diperiksa_oleh
       FROM activity_rows
       WHERE activity_type IN ('pindah_keluar', 'pindah_masuk')
       GROUP BY commit_id, product_id
     )
     SELECT * FROM normal_activities
     UNION ALL
     SELECT * FROM transfer_activities
     ORDER BY waktu DESC
     LIMIT ${MAX_DATA_ROWS}`,
    values
  );

  return result.rows;
}

async function isDeletedProductMentioned(question) {
  const result = await pool.query(
    'SELECT code, name FROM products WHERE deleted_at IS NOT NULL'
  );

  const normalizedQuestion = normalize(question);

  return result.rows.some((product) => {
    const code = normalize(product.code);
    return (
      (code && normalizedQuestion.includes(code)) ||
      getSimilarity(question, product.name) >= 0.5
    );
  });
}

async function getAIData(intent, question, user) {
  if (intent === 'prosedur_stok' || intent === 'di_luar_konteks') {
    return [];
  }

  if (!['cek_stok', 'status_selisih', 'riwayat_aktivitas'].includes(intent)) {
    return [];
  }

  const entities = await resolveEntities(question);

  switch (intent) {
    case 'cek_stok':
      return getStockData(entities, question);
    case 'status_selisih':
      return getDiscrepancyData(entities, user, question);
    case 'riwayat_aktivitas':
      return getActivityData(entities, question, user);
    default:
      return [];
  }
}

module.exports = {
  getAIData,
  resolveEntities,
  isDeletedProductMentioned,
};
