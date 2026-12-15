import { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import Button from "@/components/ui/Button";
import FormField from "@/components/ui/FormField";
import PasswordField from "@/components/ui/PasswordField";
import { useAuth } from "./AuthContext";
import { getErrorMessage, USE_MOCK } from "@/services/api/client";
import { SAMPLE_USERS } from "@/services/api/mock/users";

const schema = z.object({
  email: z.string().min(1, "Email wajib diisi").email("Format email tidak valid"),
  password: z.string().min(1, "Password wajib diisi"),
});

const INPUT_CLASS =
  "h-12 rounded-xl border-slate-300 lg:h-14 bg-white text-[15px] text-[#15243D] placeholder:text-[#667085] " +
  "[&:-webkit-autofill]:[-webkit-box-shadow:0_0_0_1000px_#fff_inset] " +
  "[&:-webkit-autofill]:[-webkit-text-fill-color:#15243D] " +
  "focus:border-[#0049AC] focus:ring-2 focus:ring-[#F5DE3D]";

export default function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [formError, setFormError] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "" },
  });

  if (user) return <Navigate to="/dashboard" replace />;

  const onSubmit = async (values) => {
    setFormError("");
    try {
      await login(values);
      navigate(location.state?.from ?? "/dashboard", { replace: true });
    } catch (err) {
      setFormError(getErrorMessage(err, "Login gagal. Coba lagi."));
    }
  };

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-white lg:grid lg:h-auto lg:min-h-dvh lg:grid-cols-2 lg:overflow-visible">
      {/* ===== KIRI: foto toko ===== */}
      <aside className="relative flex min-h-[170px] flex-1 flex-col overflow-hidden bg-[#0049AC] px-6 pb-11 pt-5 text-white sm:px-12 lg:h-auto lg:min-h-dvh lg:justify-between lg:px-14 lg:py-12">
        <img
          src="/login-hd.jpeg"
          alt="Toko AkutuStocks"
          className="absolute inset-0 h-full w-full object-cover object-[30%_top] lg:object-[35%_center]"
        />
        {/* Lapisan gradasi biru supaya teks tetap terbaca */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#0B2A5B]/80 via-[#0B2A5B]/5 to-[#0B2A5B]/90" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-full bg-white p-1 shadow-[0_8px_24px_rgba(0,0,0,0.35)] lg:h-14 lg:w-14">
            <img src="/icon.png" alt="AkutuStocks Logo" className="h-full w-full rounded-full object-contain" />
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
      <main className="relative -mt-7 flex shrink-0 rounded-t-[2rem] bg-white px-6 pb-6 pt-6 sm:px-10 lg:mt-0 lg:min-h-dvh lg:rounded-none lg:px-16 lg:py-12">
        <div className="mx-auto my-auto w-full max-w-md">
          <h2 className="font-['Poppins',sans-serif] text-2xl font-bold text-[#0B2A5B] lg:text-3xl">Selamat Datang!</h2>
          <p className="mt-1 text-sm font-medium text-[#475467] lg:mt-2 lg:text-[15px]">
            Masuk ke akun AkutuStocks untuk melanjutkan.
          </p>

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-5 space-y-4 lg:mt-8 lg:space-y-5">
            {formError && (
              <div
                role="alert"
                className="rounded-xl border border-danger bg-danger/10 px-4 py-3 text-sm font-medium text-danger-ink"
              >
                {formError}
              </div>
            )}

            <FormField
              label="Email"
              type="email"
              autoComplete="username"
              placeholder="Masukkan email kamu"
              inputClassName={INPUT_CLASS}
              error={errors.email?.message}
              {...register("email")}
            />

            <div>
              <PasswordField
                label="Password"
                autoComplete="current-password"
                placeholder="Masukkan password"
                inputClassName={INPUT_CLASS}
                error={errors.password?.message}
                {...register("password")}
              />
              <p className="mt-2 text-right text-[13px] font-semibold text-[#475467]">
                Lupa password? Hubungi Owner.
              </p>
            </div>

            <Button
              type="submit"
              loading={isSubmitting}
              className="h-12 w-full rounded-xl bg-[#F5DE3D] lg:h-14 text-base font-bold text-[#0B2A5B] shadow-md shadow-yellow-700/20 transition hover:bg-[#EBCF1F] focus-visible:ring-2 focus-visible:ring-[#0049AC] focus-visible:ring-offset-2"
            >
              {isSubmitting ? "Memproses..." : "Masuk ke Akun"}
            </Button>
          </form>

          {USE_MOCK && (
            <div className="mt-7 hidden rounded-xl border border-[#F0D96A] bg-[#FFF8D9] lg:block px-4 py-3 text-xs text-[#2E2A10]">
              <p className="font-semibold">Mode Data Contoh</p>
              <p className="mt-1">Kata sandi: contoh123</p>
              <p className="mt-2 break-words leading-relaxed">{SAMPLE_USERS.map((u) => u.email).join(" · ")}</p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}