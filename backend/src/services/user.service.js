const crypto = require('crypto');
const pool = require('../config/db');
const { sendActivationEmail } = require('./email.service');

const getUsers = async ({ page = 1, limit = 10, search, role, status } = {}) => {
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.max(1, parseInt(limit, 10) || 10);
  const offset = (pageNum - 1) * limitNum;

  const conditions = ['deleted_at IS NULL'];
  const params = [];
  let paramIndex = 1;

  if (search && search.trim() !== '') {
    conditions.push(`(name ILIKE $${paramIndex} OR email ILIKE $${paramIndex})`);
    params.push(`%${search.trim()}%`);
    paramIndex++;
  }

  if (role && role.trim() !== '') {
    conditions.push(`role = $${paramIndex}`);
    params.push(role.trim());
    paramIndex++;
  }

  if (status === 'active') {
    conditions.push('is_active = true');
    conditions.push('password_hash IS NOT NULL');
  } else if (status === 'pending') {
    conditions.push('is_active = false');
    conditions.push('password_hash IS NULL');
  } else if (status === 'inactive') {
    conditions.push('is_active = false');
    conditions.push('password_hash IS NOT NULL');
  }

  const whereClause = `WHERE ${conditions.join(' AND ')}`;

  const countQuery = `SELECT COUNT(*) AS total FROM users ${whereClause}`;
  const countResult = await pool.query(countQuery, params);
  const total = parseInt(countResult.rows[0].total, 10) || 0;

  const listParams = [...params, limitNum, offset];
  const listQuery = `
    SELECT
      id,
      name,
      email,
      role,
      is_active,
      created_at,
      activation_expires_at,
      (is_active = false AND password_hash IS NULL) AS pending_activation
    FROM users
    ${whereClause}
    ORDER BY created_at DESC
    LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
  `;

  const listResult = await pool.query(listQuery, listParams);
  const totalPages = total === 0 ? 0 : Math.ceil(total / limitNum);

  return {
    users: listResult.rows,
    meta: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages,
    },
  };
};

const createUser = async ({ name, email, role }) => {
  const normalizedEmail = email.trim().toLowerCase();

  const existing = await pool.query(
    'SELECT id FROM users WHERE email = $1 LIMIT 1',
    [normalizedEmail]
  );

  if (existing.rows.length > 0) {
    const error = new Error('Email sudah terdaftar');
    error.statusCode = 400;
    throw error;
  }

  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = crypto
    .createHash('sha256')
    .update(rawToken)
    .digest('hex');

  let createdUser;

  try {
    const result = await pool.query(
      `INSERT INTO users (
        name,
        email,
        password_hash,
        role,
        is_active,
        activation_token_hash,
        activation_expires_at
      )
      VALUES ($1, $2, NULL, $3, false, $4, NOW() + INTERVAL '24 hours')
      RETURNING id, name, email, role, is_active, created_at`,
      [name.trim(), normalizedEmail, role, tokenHash]
    );

    createdUser = result.rows[0];
  } catch (err) {
    if (err.code === '23505') {
      const error = new Error('Email sudah terdaftar');
      error.statusCode = 400;
      throw error;
    }
    throw err;
  }

  let emailSent = false;

  try {
    await sendActivationEmail({
      email: createdUser.email,
      name: createdUser.name,
      token: rawToken,
    });
    emailSent = true;
  } catch (err) {
    console.error('Email aktivasi gagal dikirim. Akun tetap dibuat.');
  }

  const frontendUrl = process.env.FRONTEND_URL;

  if (!emailSent && !frontendUrl) {
    console.error('FRONTEND_URL belum dikonfigurasi.');
    const error = new Error(
      'Akun berhasil dibuat, tetapi link aktivasi tidak dapat disiapkan. Hubungi administrator.'
    );
    error.statusCode = 500;
    throw error;
  }

  const activationUrl = emailSent
    ? null
    : `${frontendUrl.replace(/\/+$/, '')}/aktivasi?token=${encodeURIComponent(rawToken)}`;

  return {
    user: createdUser,
    emailSent,
    activationUrl,
  };
};

const resendActivation = async (id) => {
  const userResult = await pool.query(
    `SELECT id, name, email
     FROM users
     WHERE id = $1
       AND deleted_at IS NULL
       AND is_active = false
       AND password_hash IS NULL
     LIMIT 1`,
    [id]
  );

  if (userResult.rows.length === 0) {
    const error = new Error('Akun tidak ditemukan atau sudah diaktivasi');
    error.statusCode = 404;
    throw error;
  }

  const user = userResult.rows[0];
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

  const frontendUrl = process.env.FRONTEND_URL;
  if (!frontendUrl) {
    const error = new Error('FRONTEND_URL belum dikonfigurasi');
    error.statusCode = 500;
    throw error;
  }

  await pool.query(
    `UPDATE users
     SET activation_token_hash = $1,
         activation_expires_at = NOW() + INTERVAL '24 hours'
     WHERE id = $2`,
    [tokenHash, id]
  );

  let emailSent = false;

  try {
    await sendActivationEmail({
      email: user.email,
      name: user.name,
      token: rawToken,
    });
    emailSent = true;
  } catch (err) {
    console.error('Email aktivasi ulang gagal dikirim. Link manual disiapkan.');
  }

  const activationUrl = emailSent
    ? null
    : `${frontendUrl.replace(/\/+$/, '')}/aktivasi?token=${encodeURIComponent(rawToken)}`;

  return {
    emailSent,
    activationUrl,
    activationExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
  };
};

const updateUser = async (id, updateData = {}) => {
  const checkUser = await pool.query(
    'SELECT id, email FROM users WHERE id = $1 AND deleted_at IS NULL LIMIT 1',
    [id]
  );

  if (checkUser.rows.length === 0) {
    const error = new Error('User tidak ditemukan');
    error.statusCode = 404;
    throw error;
  }

  if (updateData.email && updateData.email !== checkUser.rows[0].email) {
    const checkEmail = await pool.query(
      'SELECT id FROM users WHERE email = $1 AND id != $2 LIMIT 1',
      [updateData.email, id]
    );

    if (checkEmail.rows.length > 0) {
      const error = new Error('Email sudah terdaftar');
      error.statusCode = 400;
      throw error;
    }
  }

  const setClauses = [];
  const values = [];
  let paramIndex = 1;

  if (updateData.name !== undefined) {
    setClauses.push(`name = $${paramIndex}`);
    values.push(updateData.name);
    paramIndex++;
  }

  if (updateData.email !== undefined) {
    setClauses.push(`email = $${paramIndex}`);
    values.push(updateData.email);
    paramIndex++;
  }

  if (updateData.role !== undefined) {
    setClauses.push(`role = $${paramIndex}`);
    values.push(updateData.role);
    paramIndex++;
  }

  if (updateData.is_active !== undefined) {
    setClauses.push(`is_active = $${paramIndex}`);
    values.push(updateData.is_active);
    paramIndex++;
  }

  if (setClauses.length === 0) {
    const getQuery = `
      SELECT id, name, email, role, is_active, created_at
      FROM users
      WHERE id = $1 AND deleted_at IS NULL
    `;
    const current = await pool.query(getQuery, [id]);
    return current.rows[0];
  }

  values.push(id);

  const updateQuery = `
    UPDATE users
    SET ${setClauses.join(', ')}
    WHERE id = $${paramIndex} AND deleted_at IS NULL
    RETURNING id, name, email, role, is_active, created_at
  `;

  try {
    const result = await pool.query(updateQuery, values);

    if (result.rows.length === 0) {
      const error = new Error('User tidak ditemukan');
      error.statusCode = 404;
      throw error;
    }

    return result.rows[0];
  } catch (err) {
    if (err.code === '23505') {
      const error = new Error('Email sudah terdaftar');
      error.statusCode = 400;
      throw error;
    }
    throw err;
  }
};

const deleteUser = async (id) => {
  const query = `
    UPDATE users
    SET deleted_at = NOW()
    WHERE id = $1 AND deleted_at IS NULL
    RETURNING id
  `;

  const result = await pool.query(query, [id]);

  if (result.rows.length === 0) {
    const error = new Error('User tidak ditemukan');
    error.statusCode = 404;
    throw error;
  }

  return true;
};

module.exports = {
  getUsers,
  createUser,
  resendActivation,
  updateUser,
  deleteUser,
};
