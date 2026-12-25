"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useToast } from "@/components/ToastProvider";
import {
  FaArrowLeft,
  FaSpinner,
  FaFloppyDisk,
  FaCircleInfo,
} from "react-icons/fa6";

interface ProfileForm {
  id: string;
  name: string;
  nim: string;
  phone: string;
  email: string;
  gender: string;
  joinedDate: string;
  status: string;
}

export default function MemberProfileEditPage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [formData, setFormData] = useState<ProfileForm>({
    id: "",
    name: "",
    nim: "",
    phone: "",
    email: "",
    gender: "Laki-laki",
    joinedDate: "-",
    status: "TIDAK AKTIF",
  });

  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // ==========================================
  // LOAD PROFILE FROM DATABASE
  // ==========================================
  useEffect(() => {
    let mounted = true;

    async function fetchProfile() {
      try {
        setLoading(true);

        const res = await fetch("/api/member/profile", {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        });

        const json = await res.json();

        if (!res.ok) {
          throw new Error(
            json.message || "Gagal memuat profil member."
          );
        }

        if (!json.success || !json.data) {
          throw new Error("Data profil member tidak ditemukan.");
        }

        if (!mounted) return;

        const p = json.data;

        setFormData({
          id: p.id || "",
          name: p.name || "",
          nim: p.memberCode || "",
          phone: p.phone === "-" ? "" : p.phone || "",
          email: p.email === "-" ? "" : p.email || "",
          gender:
            p.gender === "FEMALE" ||
            p.gender === "Perempuan"
              ? "Perempuan"
              : "Laki-laki",
          joinedDate: p.joinedDate || "-",
          status: p.status || "TIDAK AKTIF",
        });
      } catch (error) {
        console.error("Gagal memuat profil:", error);

        const message =
          error instanceof Error
            ? error.message
            : "Terjadi kesalahan saat memuat profil.";

        showToast(message, "error");
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    fetchProfile();

    return () => {
      mounted = false;
    };
  }, [showToast]);

  // ==========================================
  // HANDLE FORM CHANGE
  // ==========================================
  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement
    >
  ) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // ==========================================
  // SAVE PROFILE TO DATABASE
  // ==========================================
  const handleSubmit = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    if (isSubmitting) return;

    if (!formData.id) {
      showToast("ID profil tidak ditemukan.", "error");
      return;
    }

    if (
      !formData.name.trim() ||
      !formData.nim.trim() ||
      !formData.phone.trim() ||
      !formData.email.trim()
    ) {
      showToast("Semua data wajib diisi.", "error");
      return;
    }

    try {
      setIsSubmitting(true);

      const res = await fetch("/api/member/profile", {
        method: "PUT",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id: formData.id,
          name: formData.name.trim(),
          nim: formData.nim.trim(),
          phone: formData.phone.trim(),
          email: formData.email.trim().toLowerCase(),
          gender: formData.gender,
        }),
      });

      const json = await res.json();

      if (!res.ok || !json.success) {
        throw new Error(
          json.message || "Gagal memperbarui profil."
        );
      }

      showToast(
        json.message || "Profil berhasil diperbarui!",
        "success"
      );

      // Kembali ke halaman profil setelah berhasil disimpan
      router.push("/member/profile");
      router.refresh();
    } catch (error) {
      console.error("Update Profile Error:", error);

      const message =
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan saat memperbarui profil.";

      showToast(message, "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  // ==========================================
  // INITIALS
  // ==========================================
  const getInitials = (name: string) => {
    return name
      ? name
          .split(" ")
          .filter(Boolean)
          .map((n) => n[0])
          .join("")
          .substring(0, 2)
          .toUpperCase()
      : "M8";
  };

  // ==========================================
  // RENDER
  // ==========================================
  return (
    <div className="w-full space-y-6 pb-10">

      {/* HEADER */}
      <div className="flex items-center space-x-4">
        <Link
          href="/member/profile"
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:bg-slate-50"
        >
          <FaArrowLeft />
        </Link>

        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900">
            Edit Profil Saya
          </h1>

          <p className="text-xs text-slate-500">
            Perbarui informasi data diri akun Gym 88 di database.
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

          {/* PROFILE PREVIEW */}
          <div className="flex items-center space-x-4 border-b border-slate-100 pb-5">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-blue-600 text-2xl font-black text-white shadow-sm">
              {getInitials(formData.name)}
            </div>

            <div className="space-y-1">
              <h3 className="text-base font-bold text-slate-900">
                {formData.name || "Nama Member"}
              </h3>

              <p className="font-mono text-xs text-slate-500">
                ID: {formData.nim || "-"}
              </p>

              <span
                className={`inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
                  formData.status === "AKTIF"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-600"
                    : "border-rose-200 bg-rose-50 text-rose-600"
                }`}
              >
                {formData.status}
              </span>
            </div>
          </div>

          {/* LOADING */}
          {loading ? (
            <div className="flex items-center justify-center py-12 text-center text-slate-400">
              <FaSpinner className="mr-2 animate-spin text-lg" />
              <span>Memuat data profil dari database...</span>
            </div>
          ) : (
            <>
              {!formData.id ? (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-800">
                  Profil member belum tersedia. Silakan pastikan akun Anda sudah terdaftar sebagai member.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">

                  {/* NAME */}
                  <div>
                    <label className="mb-1 block font-bold text-slate-700">
                      Nama Lengkap <span className="text-rose-500">*</span>
                    </label>

                    <input
                      type="text"
                      name="name"
                      required
                      value={formData.name}
                      onChange={handleChange}
                      placeholder="Masukkan nama lengkap"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 font-medium text-slate-900 outline-none transition focus:border-blue-600"
                    />
                  </div>

                  {/* MEMBER CODE */}
                  <div>
                    <label className="mb-1 block font-bold text-slate-700">
                      NIM / ID Anggota <span className="text-rose-500">*</span>
                    </label>

                    <input
                      type="text"
                      name="nim"
                      required
                      value={formData.nim}
                      onChange={handleChange}
                      placeholder="Contoh: GYM88-0012"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 font-mono font-medium text-slate-900 outline-none transition focus:border-blue-600"
                    />
                  </div>

                  {/* PHONE */}
                  <div>
                    <label className="mb-1 block font-bold text-slate-700">
                      No. Handphone / WhatsApp <span className="text-rose-500">*</span>
                    </label>

                    <input
                      type="tel"
                      name="phone"
                      required
                      value={formData.phone}
                      onChange={handleChange}
                      placeholder="08xxxxxxxxxx"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 font-medium text-slate-900 outline-none transition focus:border-blue-600"
                    />
                  </div>

                  {/* EMAIL */}
                  <div>
                    <label className="mb-1 block font-bold text-slate-700">
                      Alamat Email <span className="text-rose-500">*</span>
                    </label>

                    <input
                      type="email"
                      name="email"
                      required
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="nama@email.com"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 font-medium text-slate-900 outline-none transition focus:border-blue-600"
                    />
                  </div>

                  {/* GENDER */}
                  <div>
                    <label className="mb-1 block font-bold text-slate-700">
                      Jenis Kelamin
                    </label>

                    <select
                      name="gender"
                      value={formData.gender}
                      onChange={handleChange}
                      className="w-full cursor-pointer rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 font-medium text-slate-900 outline-none transition focus:border-blue-600"
                    >
                      <option value="Laki-laki">Laki-laki</option>
                      <option value="Perempuan">Perempuan</option>
                    </select>
                  </div>

                  {/* JOINED DATE */}
                  <div>
                    <label className="mb-1 block font-bold text-slate-700">
                      Tanggal Bergabung
                    </label>

                    <input
                      type="text"
                      disabled
                      value={formData.joinedDate}
                      className="w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-100 px-4 py-2.5 font-medium text-slate-500"
                    />
                  </div>
                </div>
              )}
            </>
          )}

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
              disabled={
                isSubmitting ||
                loading ||
                !formData.id
              }
              className="flex items-center space-x-2 rounded-xl bg-blue-600 px-6 py-2.5 font-bold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              {isSubmitting ? (
                <>
                  <FaSpinner className="animate-spin" />
                  <span>Menyimpan...</span>
                </>
              ) : (
                <>
                  <FaFloppyDisk />
                  <span>Simpan Perubahan</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* SIDE INFORMATION */}
        <div className="space-y-6">

          {/* ACCOUNT INFORMATION */}
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 text-xs shadow-sm">
            <h3 className="border-b border-slate-100 pb-3 text-sm font-black text-slate-900">
              Informasi Tambahan
            </h3>

            <div className="space-y-3 text-slate-600">
              <div className="flex justify-between border-b border-slate-50 pb-2">
                <span>Status Akun:</span>
                <span className="font-bold text-emerald-600">
                  Terverifikasi
                </span>
              </div>

              <div className="flex justify-between border-b border-slate-50 pb-2">
                <span>Tipe Akun:</span>
                <span className="font-bold text-slate-900">
                  Member
                </span>
              </div>

              <div className="flex justify-between">
                <span>Lokasi Gym:</span>
                <span className="font-bold text-slate-900">
                  Gym 88 Central
                </span>
              </div>
            </div>
          </div>

          {/* HELP */}
          <div className="space-y-2 rounded-2xl border border-blue-200 bg-blue-50 p-5 text-xs">
            <h4 className="flex items-center space-x-1.5 font-bold text-blue-900">
              <FaCircleInfo className="text-blue-600" />
              <span>Petunjuk Perubahan Data</span>
            </h4>

            <p className="leading-relaxed text-slate-600">
              Pastikan alamat email dan nomor WhatsApp aktif agar Anda tetap menerima notifikasi jadwal, masa aktif membership, dan riwayat kehadiran.
            </p>

            <p className="leading-relaxed text-slate-600">
              Perubahan data akan langsung disimpan ke database setelah Anda menekan tombol Simpan Perubahan.
            </p>
          </div>
        </div>
      </form>
    </div>
  );
}