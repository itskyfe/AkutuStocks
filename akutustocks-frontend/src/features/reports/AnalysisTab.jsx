
import { useEffect, useState } from "react";
import { BarChart3, ExternalLink } from "lucide-react";
import { EmptyState } from "@/components/common/states";
import { api, getErrorMessage } from "@/services/api/client";

const raw = (import.meta.env.VITE_STREAMLIT_URL ?? "").trim();
const url =
  /^https:\/\//i.test(raw) ||
  /^http:\/\/localhost(:\d+)?(\/|$)/i.test(raw)
    ? raw
    : "";

function getStreamlitUrl(baseUrl, ticket, embed = false) {
  const parsed = new URL(baseUrl);

  parsed.searchParams.delete("embed");
  parsed.searchParams.delete("ticket");

  if (embed) {
    parsed.searchParams.set("embed", "true");
  }

  parsed.searchParams.set("ticket", ticket);

  return parsed.toString();
}

export default function AnalysisTab() {
  const [ticket, setTicket] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [openingExternal, setOpeningExternal] = useState(false);
  const [externalError, setExternalError] = useState("");

  useEffect(() => {
    if (!url) return;

    let cancelled = false;

    const requestTicket = async () => {
      setLoading(true);
      setError("");
      setTicket("");

      try {
        const response = await api.post("/auth/streamlit-ticket");
        const newTicket = response?.data?.data?.ticket;

        if (!newTicket) {
          throw new Error("Backend tidak memberikan tiket Streamlit.");
        }

        if (!cancelled) setTicket(newTicket);
      } catch (err) {
        if (!cancelled) {
          setError(
            getErrorMessage(err, "Gagal menghubungkan dashboard.")
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    requestTicket();

    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const handleOpenExternal = async () => {
    if (openingExternal) return;

    // Buka tab kosong terlebih dahulu agar tidak diblokir browser.
    const newTab = window.open("about:blank", "_blank");

    if (!newTab) {
      setExternalError(
        "Browser memblokir tab baru. Izinkan pop-up untuk membuka Streamlit."
      );
      return;
    }

    setOpeningExternal(true);
    setExternalError("");

    try {
      // Minta tiket baru khusus untuk tab Streamlit.
      const response = await api.post("/auth/streamlit-ticket");
      const newTicket = response?.data?.data?.ticket;

      if (!newTicket) {
        throw new Error("Backend tidak memberikan tiket Streamlit.");
      }

      const targetUrl = getStreamlitUrl(url, newTicket);

      newTab.location.href = targetUrl;
    } catch (err) {
      newTab.close();

      setExternalError(
        getErrorMessage(err, "Gagal membuka dashboard Streamlit.")
      );
    } finally {
      setOpeningExternal(false);
    }
  };

  if (!url) {
    return (
      <div className="rounded-card bg-surface shadow-card">
        <EmptyState
          title="Dashboard analisis belum terhubung"
          description="Isi VITE_STREAMLIT_URL di file .env setelah dashboard di-deploy, lalu jalankan ulang aplikasi."
          action={
            <BarChart3
              className="mx-auto size-6 text-ink-muted"
              aria-hidden="true"
            />
          }
        />
      </div>
    );
  }

  const iframeUrl = ticket ? getStreamlitUrl(url, ticket, true) : null;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-card bg-surface p-4 shadow-card">
        <div>
          <p className="text-sm font-medium text-ink">
            Dashboard Analisis
          </p>
          <p className="text-xs text-ink-muted">
            Dashboard juga dapat dibuka langsung melalui Streamlit.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenExternal}
          disabled={openingExternal}
          className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-4 py-2 text-sm font-medium text-ink hover:bg-canvas disabled:cursor-not-allowed disabled:opacity-60"
        >
          {openingExternal ? "Membuka Streamlit..." : "Buka Link Streamlit"}
          <ExternalLink className="size-4" aria-hidden="true" />
        </button>
      </div>

      {externalError && (
        <p className="text-sm text-red-600">{externalError}</p>
      )}

      {loading ? (
        <div className="flex min-h-[560px] items-center justify-center rounded-card bg-surface shadow-card">
          <p className="text-sm text-ink-muted">
            Menghubungkan dashboard analisis...
          </p>
        </div>
      ) : error || !ticket ? (
        <div className="flex min-h-[320px] flex-col items-center justify-center gap-3 rounded-card bg-surface p-6 text-center shadow-card">
          <BarChart3 className="size-8 text-ink-muted" aria-hidden="true" />

          <p className="text-sm text-ink">
            {error || "Tiket dashboard tidak tersedia."}
          </p>

          <button
            type="button"
            onClick={() => setAttempt((value) => value + 1)}
            className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white"
          >
            Coba hubungkan lagi
          </button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-card bg-surface shadow-card">
          <iframe
            key={ticket}
            title="Dashboard analisis stok (Streamlit)"
            src={iframeUrl}
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
            referrerPolicy="no-referrer"
            className="h-[80vh] min-h-[560px] w-full border-0"
          />
        </div>
      )}
    </div>
  );
}
