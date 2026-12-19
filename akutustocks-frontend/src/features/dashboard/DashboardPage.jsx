import { useEffect, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Boxes, ChevronDown, Search, TrendingUp, TriangleAlert, FileWarning, Package } from "lucide-react";
import StatCard from "@/components/common/StatCard";
import StockStatusBadge from "@/components/common/StockStatusBadge";
import DataTable from "@/components/common/DataTable";
import Pagination from "@/components/common/Pagination";
import { useWarehouse } from "@/app/providers/WarehouseContext";
import { cn } from "@/lib/utils";
import { ATTENTION_ROWS, FLOW, NEAR_MIN, STOCK_BY_WAREHOUSE } from "./sampleData";

const PAGE_SIZE = 16;
const BAR_COLORS = ["#004aad", "#5585c8", "#8fb0dd"];
const fmtDate = (iso) => new Intl.DateTimeFormat("id-ID", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(iso));

function Card({ title, right, children, className = "" }) {
  return (
    <section className={cn("min-w-0 overflow-hidden rounded-card bg-surface p-4 shadow-card sm:p-6", className)}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 sm:flex-nowrap sm:gap-3">
        <h2 className="min-w-0 truncate font-display text-base font-semibold">{title}</h2>
        {right && <div className="shrink-0">{right}</div>}
      </div>
      {children}
    </section>
  );
}

export default function DashboardPage() {
  const { warehouseId } = useWarehouse();
  const [period, setPeriod] = useState("7");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);

  const flow = FLOW[period];
  const totalIn = flow.reduce((s, d) => s + d.masuk, 0);
  const totalOut = flow.reduce((s, d) => s + d.keluar, 0);

  const filteredRows = useMemo(
    () =>
      ATTENTION_ROWS.filter(
        (r) =>
          (warehouseId === "all" || r.warehouseId === warehouseId) &&
          (statusFilter === "all" || r.status === statusFilter) &&
          `${r.name} ${r.code}`.toLowerCase().includes(query.trim().toLowerCase())
      ),
    [warehouseId, statusFilter, query]
  );

  useEffect(() => {
    setPage(1);
  }, [warehouseId, statusFilter, query]);

  const pageCount = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const paginatedRows = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredRows.slice(start, start + PAGE_SIZE);
  }, [filteredRows, currentPage]);

  const first = filteredRows.length ? (currentPage - 1) * PAGE_SIZE + 1 : 0;
  const last = Math.min(currentPage * PAGE_SIZE, filteredRows.length);

  const columns = [
    {
      key: "name",
      header: "Nama Produk",
      cell: (r) => (
        <div className="flex items-center gap-3">
          <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-md bg-primary/10 text-primary">
            <Package className="size-4" />
          </span>
          <span className="font-medium text-ink">{r.name}</span>
        </div>
      ),
    },
    {
      key: "code",
      header: "Kode",
      cell: (r) => (
        <span className="rounded bg-primary/10 px-2 py-0.5 font-mono text-xs font-semibold tabular-nums text-primary">
          {r.code}
        </span>
      ),
    },
    { key: "warehouse", header: "Gudang", cell: (r) => <span className="whitespace-nowrap text-sm text-ink">{r.warehouse}</span> },
    {
      key: "checkedAt",
      header: "Tanggal Pengecekan",
      cell: (r) => <span className="whitespace-nowrap text-xs text-ink-muted">{fmtDate(r.checkedAt)}</span>,
    },
    {
      key: "qty",
      header: "Stok",
      align: "right",
      cell: (r) => (
        <span className={cn("font-semibold tabular-nums", r.qty <= 0 ? "text-danger-ink" : "text-ink")}>
          {r.qty}
        </span>
      ),
    },
    {
      key: "min",
      header: "Min.",
      align: "right",
      cell: (r) => <span className="tabular-nums text-ink-muted">{r.min}</span>,
    },
    {
      key: "status",
      header: "Status",
      align: "center",
      cell: (r) => <StockStatusBadge status={r.status} />,
    },
  ];

  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2 xl:grid-cols-3">
        <StatCard
          label="Total Barang"
          value="40"
          unit="SKU"
          caption="1.200 unit"
          icon={Package}
          tone="info"
          footer={
            <>
              <span className="inline-flex items-center gap-1.5 font-semibold text-success-ink">
                <TrendingUp className="size-4" aria-hidden="true" /> 8,5%
              </span>
              <span className="text-ink-muted">Minggu lalu</span>
            </>
          }
        />
        <StatCard
          label="Stok Menipis"
          value="4"
          unit="Barang"
          caption="1 SKU habis"
          icon={Boxes}
          tone="warning"
          footer={
            <span className="inline-flex items-center gap-1.5 font-semibold text-warning-ink">
              <TriangleAlert className="size-4" aria-hidden="true" /> Perlu restok
            </span>
          }
        />
        <StatCard
          label="Selisih Stok"
          value="3"
          unit="Kasus"
          caption="Periksa kembali unit"
          icon={FileWarning}
          tone="danger"
          footer={
            <span className="inline-flex items-center gap-1.5 font-semibold text-danger-ink">
              <TriangleAlert className="size-4" aria-hidden="true" /> Tindak lanjut
            </span>
          }
        />
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-2 xl:grid-cols-3">
        <Card title="Stok per Gudang" right={<span className="rounded-lg bg-canvas px-2.5 py-1 text-xs text-ink-muted sm:px-3 sm:py-1.5">Posisi saat ini</span>}>
          <div role="img" aria-label="Diagram batang stok per gudang" className="min-w-0">
            <ResponsiveContainer width="100%" height={230}>
              <BarChart data={STOCK_BY_WAREHOUSE} margin={{ top: 18, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e4e7ec" />
                <XAxis dataKey="name" tickLine={false} axisLine={false} fontSize={12} />
                <YAxis tickLine={false} axisLine={false} fontSize={12} width={38} />
                <Tooltip formatter={(v) => [`${v} unit`, "Stok"]} cursor={{ fill: "#f7f8fa" }} />
                <Bar dataKey="total" radius={[4, 4, 0, 0]} maxBarSize={52}>
                  {STOCK_BY_WAREHOUSE.map((d, i) => (
                    <Cell key={d.id} fill={BAR_COLORS[i]} />
                  ))}
                  <LabelList dataKey="total" position="top" fontSize={12} fontWeight={600} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-2 text-xs text-ink-muted">Satuan: unit. Ringkasan: Gudang 1 memiliki stok terbanyak (476), Gudang 3 paling sedikit (234).</p>
        </Card>

        <Card
          title="Barang Masuk & Keluar"
          right={
            <div className="relative w-36 shrink-0 sm:w-40">
              <label htmlFor="periode-arus" className="sr-only">Periode</label>
              <select
                id="periode-arus"
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                className="h-9 w-full appearance-none rounded-lg border border-line bg-canvas pl-3 pr-8 text-xs text-ink"
              >
                <option value="7">7 Hari Terakhir</option>
                <option value="30">30 Hari Terakhir</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
            </div>
          }
        >
          <p className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-muted">
            <span className="inline-flex items-center gap-1.5"><span className="h-0.5 w-4 bg-[#e8456b]" aria-hidden="true" /> {totalIn} unit masuk</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-0.5 w-4 border-t-2 border-dashed border-[#4a3df0]" aria-hidden="true" /> {totalOut} unit keluar</span>
          </p>
          <div role="img" aria-label={`Grafik garis barang masuk ${totalIn} unit dan keluar ${totalOut} unit`} className="min-w-0">
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={flow} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e4e7ec" />
                <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={12} />
                <YAxis tickLine={false} axisLine={false} fontSize={12} width={38} />
                <Tooltip />
                <Line type="monotone" dataKey="masuk" name="Masuk" stroke="#e8456b" strokeWidth={2.5} dot={false} />
                <Line type="monotone" dataKey="keluar" name="Keluar" stroke="#4a3df0" strokeWidth={2.5} strokeDasharray="6 4" dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="Stok Mendekati Batas Minimum" className="lg:col-span-2 xl:col-span-1">
          <ul className="space-y-3.5">
            {NEAR_MIN.map((p) => {
              const pct = Math.min(100, Math.round((p.qty / p.min) * 100));
              return (
                <li key={p.name} className="min-w-0">
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="min-w-0 flex-1 truncate">{p.name}</span>
                    <span className="shrink-0 whitespace-nowrap text-xs font-semibold tabular-nums text-primary">
                      {p.qty} / {p.min}
                    </span>
                  </div>
                  <div className="mt-1.5 h-2.5 overflow-hidden rounded-sm bg-line" role="img" aria-label={`${pct}% dari batas minimum`}>
                    <div className={pct < 50 ? "h-full bg-danger" : "h-full bg-primary"} style={{ width: `${pct}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 text-xs text-ink-muted">Stok saat ini dibanding batas minimum. Penuh = sudah mencapai batas.</p>
        </Card>
      </div>

      <section className="mt-5 min-w-0 overflow-hidden rounded-card bg-surface p-4 shadow-card sm:p-6">
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-semibold sm:text-xl">Barang Perlu Perhatian</h2>
            <p className="mt-1 text-sm text-ink-muted">Daftar barang dengan stok menipis atau habis.</p>
          </div>
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap sm:items-end">
            <div className="relative w-full sm:w-64 sm:shrink-0">
              <label htmlFor="cari-perhatian" className="mb-1 block text-xs font-normal text-ink-muted">
                Pencarian
              </label>
              <Search className="pointer-events-none absolute bottom-3.5 left-3 size-4 text-ink-muted" aria-hidden="true" />
              <input
                id="cari-perhatian"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari nama barang atau kode…"
                className="h-11 w-full rounded-lg border border-line bg-canvas pl-9 pr-3 text-sm"
              />
            </div>

            <div className="w-full sm:w-44 sm:shrink-0">
              <label htmlFor="filter-status-perhatian" className="mb-1 block text-xs font-normal text-ink-muted">
                Status
              </label>
              <div className="relative">
                <select
                  id="filter-status-perhatian"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="h-11 w-full cursor-pointer appearance-none rounded-lg border border-primary bg-primary pl-3.5 pr-9 text-sm font-medium text-white shadow-sm transition hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-primary/35"
                >
                  <option value="all" className="bg-surface text-ink">Semua status</option>
                  <option value="LOW" className="bg-surface text-ink">Stok Menipis</option>
                  <option value="OUT" className="bg-surface text-ink">Stok Habis</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-white" aria-hidden="true" />
              </div>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-line bg-canvas/50">
          <DataTable
            dense
            caption="Barang yang stoknya menipis atau habis"
            columns={columns}
            rows={paginatedRows}
            emptyTitle="Tidak ada barang yang perlu perhatian"
            emptyDescription="Coba ubah kata kunci, filter status, atau pilihan gudang."
          />
        </div>

        <Pagination
          page={currentPage}
          pageCount={pageCount}
          onChange={(p) => setPage(Math.min(Math.max(1, p), pageCount))}
          summary={`Menampilkan ${first} - ${last} dari ${filteredRows.length} barang`}
        />
      </section>
    </>
  );
}