import { useEffect, useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CheckCircle2, Clock, Mail, Pencil, PlusCircle, RefreshCw, Search, Trash2, Users as UsersIcon } from "lucide-react";
import StatCard from "@/components/common/StatCard";
import DataTable from "@/components/common/DataTable";
import Pagination from "@/components/common/Pagination";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import { LoadingState, ErrorState } from "@/components/common/states";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import { useAuth } from "@/features/auth/AuthContext";
import { ROLES, ROLE_LABEL } from "@/lib/constants";
import { useDebouncedValue } from "@/lib/hooks";
import { cn } from "@/lib/utils";
import { getErrorMessage } from "@/services/api/client";
import * as usersApi from "@/services/api/users.api";
import UserFormDialog from "./UserFormDialog";
import { AccountStatusBadge, expiryText, fmtDate, initials } from "./userUtils";

const PAGE_SIZE = 10;

const ROLE_BADGE_TONE = {
  [ROLES.OWNER]: "bg-primary/12 text-primary ring-1 ring-primary/25",
  [ROLES.SPV]: "bg-violet-500/12 text-violet-700 ring-1 ring-violet-500/25",
  [ROLES.STAFF]: "bg-amber-500/15 text-amber-800 ring-1 ring-amber-500/30",
};

function RolePill({ role }) {
  const label = ROLE_LABEL[role] ?? role ?? "-";
  const tone = ROLE_BADGE_TONE[role] ?? "bg-canvas text-ink ring-1 ring-line";
  return (
    <span className={cn("inline-flex items-center rounded-full px-3 py-1 text-xs font-medium", tone)}>
      {label}
    </span>
  );
}

export default function UsersPage() {
  const { user: me } = useAuth();
  const qc = useQueryClient();
  const [query, setQuery] = useState("");
  const [role, setRole] = useState("all");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [resetting, setResetting] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [toDeactivate, setToDeactivate] = useState(null);

  const search = useDebouncedValue(query);
  const filters = { search, role, status };

  // Daftar halaman aktif (paginasi dari server: GET /users?page&limit)
  const list = useQuery({
    queryKey: ["users", "list", { page, ...filters }],
    queryFn: () => usersApi.listUsers({ page, limit: PAGE_SIZE, ...filters }),
    placeholderData: keepPreviousData,
  });
  const meta = list.data?.meta;
  const rows = list.data?.data ?? [];

  // Angka kartu ringkasan diambil dari meta.total (limit=1) agar tidak perlu memuat semua pengguna
  const totalQ = useQuery({ queryKey: ["users", "count", "all"], queryFn: () => usersApi.listUsers({ page: 1, limit: 1 }) });
  const activeQ = useQuery({ queryKey: ["users", "count", "active"], queryFn: () => usersApi.listUsers({ page: 1, limit: 1, status: "active" }) });
  const pendingQ = useQuery({ queryKey: ["users", "count", "pending"], queryFn: () => usersApi.listUsers({ page: 1, limit: 1, status: "pending" }) });
  const total = totalQ.data?.meta.total;
  const activeCount = activeQ.data?.meta.total;
  const pendingCount = pendingQ.data?.meta.total;
  const pendingFirst = pendingQ.data?.data?.[0];

  // Bila halaman saat ini melewati halaman terakhir (mis. setelah menonaktifkan item terakhir), mundur
  useEffect(() => {
    if (meta && page > meta.totalPages) setPage(Math.max(1, meta.totalPages));
  }, [meta, page]);

  const invalidate = () => qc.invalidateQueries({ queryKey: ["users"] });

  const handleResetFilters = async () => {
    setResetting(true);
    try {
      setQuery("");
      setRole("all");
      setStatus("all");
      setPage(1);
      await qc.invalidateQueries({ queryKey: ["users"] });
    } catch (err) {
      toast.error(getErrorMessage(err, "Gagal mereset filter."));
    } finally {
      setResetting(false);
    }
  };

  const saveMutation = useMutation({
    mutationFn: (values) => (editing ? usersApi.updateUser(editing.id, values) : usersApi.createUser(values)),
    onSuccess: (result) => {
      if (editing) {
        toast.success("Data akun berhasil diperbarui.");
      } else if (result.emailSent) {
        toast.success("Akun berhasil dibuat. Tautan aktivasi telah dikirim ke email pengguna.");
            } else {
        toast.success("Akun berhasil dibuat. Silakan bagikan link aktivasi kepada pengguna.", {
          description: result.activationUrl,
          duration: Infinity,
          action: {
            label: "Salin link",
            onClick: async () => {
              try {
                await navigator.clipboard.writeText(result.activationUrl);
                toast.success("Link aktivasi berhasil disalin.");
              } catch {
                toast.error("Link gagal disalin. Silakan salin link yang tampil pada notifikasi.");
              }
            },
          },
        });
      }

      setFormOpen(false);
      invalidate();
    },
  });

  const deactivateMutation = useMutation({
    mutationFn: (u) => usersApi.deactivateUser(u.id),
    onSuccess: () => {
      toast.success("Akun berhasil dinonaktifkan.");
      setToDeactivate(null);
      invalidate();
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
      setToDeactivate(null);
    },
  });

  const resendMutation = useMutation({
    mutationFn: (u) => usersApi.resendActivation(u.id),
    onSuccess: (result) => {
      invalidate();

      if (result.emailSent) {
        toast.success("Tautan aktivasi baru telah dikirim ke email pengguna.");
        return;
      }

      toast.success("Link aktivasi baru siap dibagikan.", {
        description: result.activationUrl,
        duration: Infinity,
        action: {
          label: "Salin link",
          onClick: async () => {
            try {
              await navigator.clipboard.writeText(result.activationUrl);
              toast.success("Link aktivasi berhasil disalin.");
            } catch {
              toast.error("Link gagal disalin. Silakan salin link yang tampil pada notifikasi.");
            }
          },
        },
      });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const from = meta && meta.total ? (meta.page - 1) * meta.limit + 1 : 0;
  const to = meta ? Math.min(meta.page * meta.limit, meta.total) : 0;

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (u) => {
    setEditing(u);
    setFormOpen(true);
  };

  const iconBtn = "grid size-9 place-items-center rounded-lg text-ink-muted hover:bg-canvas hover:text-ink disabled:opacity-40";
  const isBusy = list.isFetching || resetting;
  const filterLabelClass = "mb-1 block text-xs font-normal text-ink-muted";

  const columns = [
    {
      key: "name",
      header: "Pengguna",
      cell: (u) => (
        <div className="flex items-center gap-3">
          <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-primary text-xs font-semibold text-white">
            {initials(u.name)}
          </span>
          <span className="font-medium">
            {u.name}
            {u.id === me.id && <span className="ml-2 text-xs font-normal text-ink-muted">(Anda)</span>}
          </span>
        </div>
      ),
    },
    { key: "email", header: "Email" },
    { key: "role", header: "Role", cell: (u) => <RolePill role={u.role} /> },
    {
      key: "status",
      header: "Status Akun",
      cell: (u) => (
        <div>
          <AccountStatusBadge user={u} />
          {!u.deleted_at && u.pending_activation && u.activation_expires_at && (
            <p className="mt-1 text-xs text-ink-muted">Tautan {expiryText(u.activation_expires_at)}</p>
          )}
        </div>
      ),
    },
    { key: "created_at", header: "Tanggal Dibuat", cell: (u) => fmtDate(u.created_at) },
    {
      key: "actions",
      header: "Aksi",
      align: "right",
      cell: (u) => {
        const gone = Boolean(u.deleted_at);
        return (
          <div className="flex justify-end gap-1">
            {!gone && u.pending_activation && (
              <button type="button" className={iconBtn} aria-label={`Kirim ulang aktivasi ${u.name}`} title="Kirim ulang aktivasi" onClick={() => resendMutation.mutate(u)} disabled={resendMutation.isPending}>
                <Mail className="size-[18px]" />
              </button>
            )}
            <button type="button" className={iconBtn} aria-label={`Ubah ${u.name}`} title="Ubah" onClick={() => openEdit(u)} disabled={gone}>
              <Pencil className="size-[18px]" />
            </button>
            <button
              type="button"
              className={iconBtn}
              aria-label={`Nonaktifkan ${u.name}`}
              title={u.id === me.id ? "Anda tidak dapat menonaktifkan akun sendiri" : "Nonaktifkan"}
              onClick={() => setToDeactivate(u)}
              disabled={gone || u.id === me.id}
            >
              <Trash2 className="size-[18px]" />
            </button>
          </div>
        );
      },
    },
  ];

  return (
    <>
      {list.isLoading ? (
        <LoadingState label="Memuat daftar pengguna…" />
      ) : list.isError ? (
        <div className="rounded-card bg-surface shadow-card">
          <ErrorState message={getErrorMessage(list.error)} onRetry={list.refetch} />
        </div>
      ) : (
        <>
          <div className="grid gap-5 md:grid-cols-3">
            <StatCard label="Total Pengguna" value={total ?? "—"} unit="Pengguna" icon={UsersIcon} tone="info" />
            <StatCard
              label="Akun Aktif"
              value={activeCount ?? "—"}
              unit="Akun"
              icon={CheckCircle2}
              tone="success"
              footer={
                total ? (
                  <span className="text-xs text-ink-muted">
                    <b className="text-success-ink">{Math.round(((activeCount ?? 0) / total) * 100)}%</b> pengguna telah aktif
                  </span>
                ) : null
              }
            />
            <StatCard
              label="Menunggu Aktivasi"
              value={pendingCount ?? "—"}
              unit="Akun"
              icon={Clock}
              tone="warning"
              footer={
                <span className="text-xs text-warning-ink">
                  {pendingFirst ? `${pendingFirst.name} (tautan ${expiryText(pendingFirst.activation_expires_at) || "—"})` : "Semua akun sudah aktif"}
                </span>
              }
            />
          </div>

          <section className="mt-5 rounded-card bg-surface p-6 shadow-card">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <div className="flex flex-wrap items-end gap-3">
                <div className="relative w-full shrink-0 sm:w-72">
                  <label htmlFor="cari-user" className={filterLabelClass}>
                    Pencarian
                  </label>
                  <Search className="pointer-events-none absolute bottom-3.5 left-3 size-4 text-ink-muted" aria-hidden="true" />
                  <input
                    id="cari-user"
                    value={query}
                    onChange={(e) => { setQuery(e.target.value); setPage(1); }}
                    placeholder="Cari nama atau email…"
                    className="h-11 w-full rounded-lg border border-line bg-canvas pl-9 pr-3 text-sm"
                  />
                </div>
                <Select
                  label="Role"
                  labelClassName={filterLabelClass}
                  value={role}
                  onChange={(e) => { setRole(e.target.value); setPage(1); }}
                  options={[{ value: "all", label: "Semua role" }, ...[ROLES.OWNER, ROLES.SPV, ROLES.STAFF].map((r) => ({ value: r, label: ROLE_LABEL[r] }))]}
                  className="w-40 shrink-0"
                  selectClassName="bg-canvas"
                />
                <Select
                  label="Status"
                  labelClassName={filterLabelClass}
                  value={status}
                  onChange={(e) => { setStatus(e.target.value); setPage(1); }}
                  options={[
                    { value: "all", label: "Semua status" },
                    { value: "active", label: "Aktif" },
                    { value: "pending", label: "Belum Aktif" },
                  ]}
                  className="w-40 shrink-0"
                  selectClassName="bg-canvas"
                />
                <Button
                  type="button"
                  variant="secondary"
                  onClick={handleResetFilters}
                  disabled={isBusy}
                  aria-label="Reset filter"
                  title="Reset filter"
                  className="h-11 w-11 shrink-0 p-0"
                >
                  <RefreshCw className={cn("size-4", isBusy && "animate-spin")} aria-hidden="true" />
                </Button>
              </div>

              <Button onClick={openCreate} className="h-11 shrink-0 px-4">
                <PlusCircle className="size-4" aria-hidden="true" /> Tambah Akun
              </Button>
            </div>

            <DataTable
              caption="Daftar pengguna"
              columns={columns}
              rows={rows}
              emptyTitle="Tidak ada pengguna yang cocok"
              emptyDescription="Ubah kata kunci atau filter, atau tambahkan akun baru."
            />
            <Pagination
              page={meta?.page ?? 1}
              pageCount={meta?.totalPages ?? 1}
              onChange={(p) => setPage(Math.min(Math.max(1, p), meta?.totalPages ?? 1))}
              summary={`Menampilkan ${from} – ${to} dari ${meta?.total ?? 0} pengguna`}
            />
          </section>
        </>
      )}

      <UserFormDialog
        open={formOpen}
        user={editing}
        onClose={() => setFormOpen(false)}
        onSubmit={(values) => saveMutation.mutateAsync(values)}
      />

      <ConfirmDialog
        open={Boolean(toDeactivate)}
        tone="danger"
        title="Nonaktifkan akun ini?"
        description={toDeactivate ? `${toDeactivate.name} tidak akan bisa login lagi. Riwayat aktivitasnya tetap tersimpan.` : ""}
        confirmLabel="Nonaktifkan"
        loading={deactivateMutation.isPending}
        onConfirm={() => deactivateMutation.mutate(toDeactivate)}
        onCancel={() => setToDeactivate(null)}
      />
    </>
  );
}