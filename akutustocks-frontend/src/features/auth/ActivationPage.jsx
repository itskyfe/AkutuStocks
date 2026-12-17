import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import Button from "@/components/ui/Button";
import PasswordField from "@/components/ui/PasswordField";
import { LoadingState } from "@/components/common/states";
import PasswordStrength from "./PasswordStrength";
import { passwordSchema } from "./passwordRules";
import * as authApi from "@/services/api/auth.api";
import { getErrorMessage } from "@/services/api/client";
import { useAuth } from "./AuthContext";

const schema = z
  .object({
    password: passwordSchema,
    confirm: z.string().min(1, "Konfirmasi password wajib diisi"),
  })
  .refine((v) => v.password === v.confirm, {
    path: ["confirm"],
    message: "Konfirmasi password tidak sama",
  });

const INPUT_CLASS =
  "h-12 rounded-xl border-slate-300 lg:h-14 bg-white text-[15px] text-[#15243D] placeholder:text-[#667085] " +
  "[&:-webkit-autofill]:[-webkit-box-shadow:0_0_0_1000px_#fff_inset] " +
  "[&:-webkit-autofill]:[-webkit-text-fill-color:#15243D] " +
  "focus:border-[#0049AC] focus:ring-2 focus:ring-[#F5DE3D]";

const SUBMIT_BTN_CLASS =
  "h-12 w-full rounded-xl bg-[#F5DE3D] lg:h-14 text-base font-bold text-[#0B2A5B] shadow-md shadow-yellow-700/20 transition hover:bg-[#EBCF1F] focus-visible:ring-2 focus-visible:ring-[#0049AC] focus-visible:ring-offset-2";

function AuthSplitLayout({ heading, subtitle, children }) {
  return (
    <div className="flex min-h-dvh flex-col bg-white lg:grid lg:grid-cols-2">
      {/* ===== KIRI: foto toko ===== */}
      <aside className="relative flex min-h-[170px] flex-col justify-between overflow-hidden bg-[#0049AC] px-6 pb-11 pt-5 text-white sm:px-12 lg:min-h-dvh lg:px-14 lg:py-12">
        <img
          src="/login-hd.jpeg"
          alt="Toko AkutuStocks"
          className="absolute inset-0 h-full w-full object-cover object-[30%_top] lg:object-[35%_center]"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0B2A5B]/80 via-[#0B2A5B]/5 to-[#0B2A5B]/90" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-full bg-white p-1 shadow-[0_8px_24px_rgba(0,0,0,0.35)] lg:h-14 lg:w-14">
            <img
              src="/icon.png"
              alt="AkutuStocks Logo"
              className="h-full w-full rounded-full object-contain"
            />
          </div>
          <span className="font-['Poppins',sans-serif] text-xl font-bold tracking-tight drop-shadow">
            AkutuStocks
          </span>
        </div>

        <div className="relative z-10 mt-auto pt-3 lg:pt-0">
          <h1 className="max-w-lg font-['Poppins',sans-serif] text-xl font-bold leading-tight drop-shadow sm:text-3xl lg:text-4xl lg:leading-[1.2]">
            Kelola stok lebih mudah,
            <br />
            <span className="text-[#F5DE3D]">bisnis lebih terarah.</span>
          </h1>
          <p className="mt-3 hidden max-w-md text-base leading-relaxed text-white/90 lg:block">
            Pantau persediaan barang dan pastikan setiap stok tercatat lebih akurat.
          </p>
          <p className="mt-6 hidden text-sm text-white/70 lg:block">© 2026 AkutuStocks</p>
        </div>
      </aside>

      {/* ===== KANAN: form (putih) ===== */}
      <main className="relative -mt-7 flex flex-1 rounded-t-[2rem] bg-white px-6 pb-8 pt-6 sm:px-10 lg:mt-0 lg:min-h-dvh lg:rounded-none lg:px-16 lg:py-12">
        <div className="mx-auto my-auto w-full max-w-md">
          <h2 className="font-['Poppins',sans-serif] text-2xl font-bold text-[#0B2A5B] lg:text-3xl">
            {heading}
          </h2>
          {subtitle && (
            <p className="mt-1 text-sm font-medium text-[#475467] lg:mt-2 lg:text-[15px]">
              {subtitle}
            </p>
          )}

          <div className="mt-5 lg:mt-8">{children}</div>
        </div>
      </main>
    </div>
  );
}

function InvalidLink({ message }) {
  return (
    <AuthSplitLayout heading="Tautan tidak dapat dipakai" subtitle={message}>
      <div className="space-y-5">
        <p className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-3 text-sm text-[#475467]">
          Minta Owner mengirim ulang tautan aktivasi ke email kamu.
        </p>
        <Link to="/login" className="block">
          <Button className={SUBMIT_BTN_CLASS}>Ke halaman login</Button>
        </Link>
      </div>
    </AuthSplitLayout>
  );
}

export default function ActivationPage() {
  const [params] = useSearchParams();
  const token = params.get("token");
  const navigate = useNavigate();
  const [formError, setFormError] = useState("");
  const { login } = useAuth();

  // Validasi token + ambil nama/email pemilik akun
  const info = useQuery({
    queryKey: ["activation", token],
    queryFn: () => authApi.getActivation(token),
    enabled: Boolean(token),
    retry: false,
    staleTime: Infinity,
  });

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { password: "", confirm: "" },
  });

  const password = useWatch({ control, name: "password" }) ?? "";

  if (!token) return <InvalidLink message="Tautan aktivasi tidak lengkap." />;
  if (info.isLoading) {
    return (
      <AuthSplitLayout
        heading="Aktivasi Akun Anda"
        subtitle="Sedang memeriksa tautan aktivasi..."
      >
        <div className="py-8">
          <LoadingState label="Memeriksa tautan aktivasi…" />
        </div>
      </AuthSplitLayout>
    );
  }
  if (info.isError) {
    return (
      <InvalidLink
        message={getErrorMessage(
          info.error,
          "Tautan aktivasi tidak valid atau sudah kedaluwarsa."
        )}
      />
    );
  }

  const onSubmit = async ({ password }) => {
    setFormError("");

    try {
      await authApi.activate({ token, password });

      try {
        await login({ email, password });

        toast.success("Akun berhasil diaktifkan. Selamat datang di AkutuStocks!");
        navigate("/dashboard", { replace: true });
      } catch {
        toast.success("Akun berhasil diaktifkan. Silakan login dengan akun baru.");
        navigate("/login", { replace: true });
      }
    } catch (err) {
      setFormError(getErrorMessage(err, "Aktivasi gagal. Coba lagi."));
    }
  };

  const { name, email } = info.data;

  return (
    <AuthSplitLayout
      heading="Aktivasi Akun Anda"
      subtitle={`Halo ${name}, buat password baru untuk mulai menggunakan AkutuStocks.`}
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4 lg:space-y-5">
        <div className="rounded-xl border border-[#F0D96A] bg-[#FFF8D9] px-4 py-3 text-sm text-[#2E2A10]">
          Akun: <span className="font-semibold text-[#0B2A5B]">{email}</span>
        </div>

        {formError && (
          <div
            role="alert"
            className="rounded-xl border border-danger bg-danger/10 px-4 py-3 text-sm font-medium text-danger-ink"
          >
            {formError}
          </div>
        )}

        <PasswordField
          label="Password Baru"
          autoComplete="new-password"
          placeholder="Masukkan password baru"
          inputClassName={INPUT_CLASS}
          error={errors.password?.message}
          {...register("password")}
        />

        <PasswordStrength password={password} />

        <PasswordField
          label="Konfirmasi Password"
          autoComplete="new-password"
          placeholder="Ulangi password baru"
          inputClassName={INPUT_CLASS}
          error={errors.confirm?.message}
          {...register("confirm")}
        />

        <Button
          type="submit"
          loading={isSubmitting}
          className={SUBMIT_BTN_CLASS}
        >
          {isSubmitting ? "Memproses…" : "Aktifkan Akun"}
        </Button>
      </form>
    </AuthSplitLayout>
  );
}