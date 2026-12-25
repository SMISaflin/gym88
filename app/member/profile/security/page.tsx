
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useToast } from "@/components/ToastProvider";

export default function MemberSecurityEditPage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);

  // ==========================================
  // HANDLE INPUT
  // ==========================================
  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const { name, value } = e.target;

    setPasswordData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // ==========================================
  // UPDATE PASSWORD
  // ==========================================
  const handleSubmit = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    if (isSubmitting) return;

    const {
      currentPassword,
      newPassword,
      confirmPassword,
    } = passwordData;

    if (!currentPassword || !newPassword || !confirmPassword) {
      showToast("Semua kolom password wajib diisi.", "error");
      return;
    }

    if (newPassword.length < 8) {
      showToast(
        "Password baru minimal 8 karakter.",
        "error"
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      showToast(
        "Konfirmasi password baru tidak cocok.",
        "error"
      );
      return;
    }

    if (currentPassword === newPassword) {
      showToast(
        "Password baru harus berbeda dari password lama.",
        "error"
      );
      return;
    }

    try {
      setIsSubmitting(true);

      const response = await fetch(
        "/api/member/profile/security",
        {
          method: "PUT",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            currentPassword,
            newPassword,
            confirmPassword,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Gagal memperbarui password."
        );
      }

      showToast(
        result.message || "Password berhasil diperbarui!",
        "success"
      );

      setPasswordData({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });

      router.push("/member/profile");
      router.refresh();
    } catch (error) {
      console.error("Update Password Error:", error);

      const message =
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan saat memperbarui password.";

      showToast(message, "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  // ==========================================
  // PASSWORD FIELD
  // ==========================================
  const passwordFields = [
    {
      label: "Password Saat Ini",
      name: "currentPassword",
      placeholder: "Masukkan password saat ini",
      show: showCurrent,
      setShow: setShowCurrent,
    },
    {
      label: "Password Baru",
      name: "newPassword",
      placeholder: "Masukkan password baru (minimal 8 karakter)",
      show: showNew,
      setShow: setShowNew,
    },
    {
      label: "Konfirmasi Password Baru",
      name: "confirmPassword",
      placeholder: "Ulangi password baru Anda",
      show: showConfirm,
      setShow: setShowConfirm,
    },
  ] as const;

  // ==========================================
  // RENDER
  // ==========================================
  return (
    <div className="w-full space-y-6">

      {/* HEADER */}
      <div className="flex items-center space-x-4">
        <Link
          href="/member/profile"
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:bg-slate-50"
        >
          <i className="fa-solid fa-arrow-left" />
        </Link>

        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900">
            Keamanan Akun
          </h1>

          <p className="text-xs text-slate-500">
            Perbarui kata sandi untuk menjaga keamanan akun Gym 88 Anda.
          </p>
        </div>
      </div>

      {/* FORM */}
      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 gap-6 lg:grid-cols-3"
      >

        {/* MAIN FORM */}
        <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 text-xs shadow-sm lg:col-span-2">

          <div className="border-b border-slate-100 pb-4">
            <h3 className="text-sm font-bold text-slate-900">
              Ubah Kata Sandi
            </h3>

            <p className="mt-0.5 text-xs text-slate-500">
              Gunakan password yang kuat dan tidak mudah ditebak.
            </p>
          </div>

          <div className="space-y-4">

            {passwordFields.map((field) => (
              <div key={field.name}>
                <label className="mb-1 block font-bold text-slate-700">
                  {field.label}{" "}
                  <span className="text-rose-500">*</span>
                </label>

                <div className="relative">
                  <input
                    type={field.show ? "text" : "password"}
                    name={field.name}
                    required
                    autoComplete={
                      field.name === "currentPassword"
                        ? "current-password"
                        : "new-password"
                    }
                    value={passwordData[field.name]}
                    onChange={handleChange}
                    placeholder={field.placeholder}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-4 pr-11 font-medium text-slate-900 outline-none transition focus:border-blue-600"
                  />

                  <button
                    type="button"
                    onClick={() =>
                      field.setShow(!field.show)
                    }
                    aria-label={
                      field.show
                        ? "Sembunyikan password"
                        : "Tampilkan password"
                    }
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-slate-600"
                  >
                    <i
                      className={`fa-solid ${
                        field.show
                          ? "fa-eye-slash"
                          : "fa-eye"
                      }`}
                    />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* PASSWORD REQUIREMENT */}
          <div className="rounded-xl border border-blue-100 bg-blue-50 p-3 text-[11px] text-blue-800">
            <i className="fa-solid fa-circle-info mr-1.5" />
            Password baru minimal 8 karakter dan maksimal 72 karakter.
          </div>

          {/* ACTION BUTTONS */}
          <div className="flex justify-end space-x-3 border-t border-slate-100 pt-4">
            <Link
              href="/member/profile"
              className="rounded-xl bg-slate-100 px-6 py-2.5 text-center font-bold text-slate-700 transition hover:bg-slate-200"
            >
              Batal
            </Link>

            <button
              type="submit"
              disabled={isSubmitting}
              className="flex items-center space-x-2 rounded-xl bg-blue-600 px-6 py-2.5 font-bold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              {isSubmitting ? (
                <>
                  <i className="fa-solid fa-spinner animate-spin" />
                  <span>Menyimpan...</span>
                </>
              ) : (
                <>
                  <i className="fa-solid fa-key" />
                  <span>Update Password</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* SIDE INFORMATION */}
        <div className="space-y-6">

          {/* SECURITY STATUS */}
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 text-xs shadow-sm">
            <h3 className="border-b border-slate-100 pb-3 text-sm font-black text-slate-900">
              Status Keamanan
            </h3>

            <div className="space-y-3 text-slate-600">
              <div className="flex justify-between border-b border-slate-50 pb-2">
                <span>Autentikasi:</span>
                <span className="font-bold text-emerald-600">
                  Session Login
                </span>
              </div>

              <div className="flex justify-between border-b border-slate-50 pb-2">
                <span>Verifikasi Password:</span>
                <span className="font-bold text-blue-600">
                  Aktif
                </span>
              </div>

              <div className="flex justify-between">
                <span>Enkripsi Password:</span>
                <span className="font-bold text-emerald-600">
                  bcrypt
                </span>
              </div>
            </div>
          </div>

          {/* SECURITY TIPS */}
          <div className="space-y-2 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-xs">
            <h4 className="flex items-center space-x-1.5 font-bold text-amber-900">
              <i className="fa-solid fa-shield-halved text-amber-600" />
              <span>Tips Keamanan Kata Sandi</span>
            </h4>

            <ul className="list-disc space-y-1.5 pl-4 leading-relaxed text-slate-600">
              <li>Gunakan minimal 8 karakter.</li>
              <li>Kombinasikan huruf, angka, dan simbol.</li>
              <li>Hindari tanggal lahir atau nomor HP.</li>
              <li>Jangan bagikan password kepada siapa pun.</li>
              <li>Jangan menggunakan password yang sama dengan akun lain.</li>
            </ul>
          </div>
        </div>
      </form>
    </div>
  );
}
