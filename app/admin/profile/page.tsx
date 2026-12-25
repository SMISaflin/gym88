
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Camera,
  UserRound,
  Save,
  LoaderCircle,
  House,
  Upload,
  X,
  ShieldCheck,
} from "lucide-react";
import { useToast } from "@/components/ToastProvider";

interface Profile {
  id: string;
  email: string;
  role: string;
  name: string;
  phone: string;
  address: string;
  gender: string;
  image: string | null;
}

export default function AdminProfilePage() {
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [profile, setProfile] = useState<Profile>({
    id: "",
    email: "",
    role: "ADMIN",
    name: "",
    phone: "",
    address: "",
    gender: "MALE",
    image: null,
  });

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [imageError, setImageError] = useState(false);

  // Memuat profil dari database
  useEffect(() => {
    let active = true;

    const loadProfile = async () => {
      try {
        const res = await fetch(
          "/api/profile?email=admin@gym88.com",
          {
            cache: "no-store",
          }
        );

        const json = await res.json();

        if (!res.ok || !json.success) {
          throw new Error(
            json.message || "Gagal memuat profil."
          );
        }

        if (active) {
          setProfile(json.data);
          setImageError(false);
        }
      } catch (error) {
        if (active) {
          showToast(
            error instanceof Error
              ? error.message
              : "Gagal memuat profil.",
            "error"
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadProfile();

    return () => {
      active = false;
    };
  }, [showToast]);

  // Membersihkan URL preview
  useEffect(() => {
    return () => {
      if (preview) {
        URL.revokeObjectURL(preview);
      }
    };
  }, [preview]);

  // Memilih foto
  const handlePhotoChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];

    if (!file) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      showToast(
        "Format foto harus JPG, PNG, atau WEBP.",
        "error"
      );
      e.target.value = "";
      return;
    }

    if (file.size === 0 || file.size > 2 * 1024 * 1024) {
      showToast(
        "Ukuran foto maksimal 2 MB.",
        "error"
      );
      e.target.value = "";
      return;
    }

    setSelectedFile(file);
    setPreview(URL.createObjectURL(file));
  };

  // Membatalkan pilihan foto
  const cancelPhoto = () => {
    setSelectedFile(null);
    setPreview(null);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // Upload foto ke server
  const handleUploadPhoto = async () => {
    if (!selectedFile || !profile.id) {
      showToast(
        "Pilih foto terlebih dahulu.",
        "error"
      );
      return;
    }

    try {
      setUploading(true);

      const formData = new FormData();

      formData.append("photo", selectedFile);
      formData.append("userId", profile.id);

      const res = await fetch(
        "/api/admin/profile/photo",
        {
          method: "POST",
          body: formData,
        }
      );

      const json = await res.json();

      if (!res.ok || !json.success) {
        throw new Error(
          json.message || "Gagal mengunggah foto."
        );
      }

      // Simpan URL permanen dari server
      setProfile((prev) => ({
        ...prev,
        image: json.data.image,
      }));

      setImageError(false);

      cancelPhoto();

      showToast(
        "Foto profil berhasil diperbarui.",
        "success"
      );
    } catch (error) {
      showToast(
        error instanceof Error
          ? error.message
          : "Gagal mengunggah foto.",
        "error"
      );
    } finally {
      setUploading(false);
    }
  };

  // Menyimpan informasi profil
  const handleSubmit = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    if (!profile.id) {
      showToast(
        "ID admin tidak ditemukan.",
        "error"
      );
      return;
    }

    try {
      setSaving(true);

      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userId: profile.id,
          name: profile.name,
          phone: profile.phone,
          address: profile.address,
          gender: profile.gender,
        }),
      });

      const json = await res.json();

      if (!res.ok || !json.success) {
        throw new Error(
          json.message || "Gagal menyimpan profil."
        );
      }

      setProfile((prev) => ({
        ...prev,
        ...json.data,
      }));

      showToast(
        "Profil Admin berhasil diperbarui.",
        "success"
      );
    } catch (error) {
      showToast(
        error instanceof Error
          ? error.message
          : "Gagal menyimpan profil.",
        "error"
      );
    } finally {
      setSaving(false);
    }
  };

  const photoSource = preview || profile.image;

  if (loading) {
    return (
      <div className="min-h-[250px] flex items-center justify-center">
        <div className="flex items-center gap-2 text-sm text-slate-500">
          <LoaderCircle
            size={18}
            className="animate-spin"
          />
          Memuat profil admin...
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-4 text-slate-700">

      {/* HEADER */}
      <div className="flex items-center justify-between border-b border-blue-200 pb-3">
        <div>
          <h1 className="text-lg font-black text-blue-700">
            Pengaturan Akun Admin
          </h1>

          <p className="text-[11px] text-slate-500 mt-0.5">
            Kelola informasi dan foto profil administrator.
          </p>
        </div>

        <Link
          href="/admin/dashboard"
          className="flex items-center gap-1.5 text-xs font-bold text-slate-400 hover:text-blue-600"
        >
          <House size={14} />
          Dashboard
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

        {/* PROFILE CARD */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm h-fit">

          <div className="flex flex-col items-center text-center">

            {/* FOTO PROFIL */}
            <div className="relative">
              <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-blue-50 bg-blue-100 flex items-center justify-center">

                {photoSource && !imageError ? (
                  <img
                    key={photoSource}
                    src={photoSource}
                    alt="Foto Profil Admin"
                    className="w-full h-full object-cover"
                    onError={() => setImageError(true)}
                  />
                ) : (
                  <UserRound
                    size={42}
                    className="text-blue-500"
                  />
                )}

              </div>

              <button
                type="button"
                onClick={() =>
                  fileInputRef.current?.click()
                }
                className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center border-2 border-white shadow"
                title="Ganti foto profil"
              >
                <Camera size={15} />
              </button>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handlePhotoChange}
              className="hidden"
            />

            <h2 className="font-black text-slate-900 text-sm mt-3">
              {profile.name}
            </h2>

            <p className="text-[11px] text-slate-500 mt-1">
              {profile.email}
            </p>

            <span className="mt-3 inline-flex items-center gap-1 bg-blue-50 text-blue-700 border border-blue-100 px-3 py-1 rounded-full text-[10px] font-bold">
              <ShieldCheck size={12} />
              {profile.role}
            </span>
          </div>

          {/* PREVIEW FOTO */}
          {selectedFile && (
            <div className="mt-4 p-3 rounded-lg bg-blue-50 border border-blue-100">

              <p className="text-[11px] font-bold text-blue-700">
                Preview foto baru
              </p>

              <p className="text-[10px] text-slate-500 truncate mt-1">
                {selectedFile.name}
              </p>

              <div className="flex gap-2 mt-3">

                <button
                  type="button"
                  onClick={cancelPhoto}
                  disabled={uploading}
                  className="flex-1 border border-slate-200 bg-white text-slate-600 rounded-lg py-2 text-[11px] font-bold flex items-center justify-center gap-1 disabled:opacity-50"
                >
                  <X size={13} />
                  Batal
                </button>

                <button
                  type="button"
                  onClick={handleUploadPhoto}
                  disabled={uploading}
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white rounded-lg py-2 text-[11px] font-bold flex items-center justify-center gap-1 disabled:opacity-50"
                >
                  {uploading ? (
                    <LoaderCircle
                      size={13}
                      className="animate-spin"
                    />
                  ) : (
                    <Upload size={13} />
                  )}

                  {uploading ? "Mengunggah" : "Simpan"}
                </button>

              </div>
            </div>
          )}

          <p className="text-[10px] text-slate-400 text-center mt-3">
            JPG, PNG, WEBP. Maksimal 2 MB.
          </p>

          <div className="border-t border-slate-100 mt-4 pt-3 space-y-2 text-[11px]">

            <div className="flex justify-between">
              <span className="text-slate-500">
                Status Sistem
              </span>

              <span className="font-bold text-emerald-600">
                Terhubung
              </span>
            </div>

            <div className="flex justify-between">
              <span className="text-slate-500">
                Hak Akses
              </span>

              <span className="font-bold text-slate-800">
                Administrator
              </span>
            </div>

          </div>
        </div>

        {/* FORM INFORMASI ADMIN */}
        <div className="md:col-span-2 bg-white border border-slate-200 rounded-xl p-5 shadow-sm">

          <div className="mb-4">
            <h2 className="text-base font-black text-slate-900">
              Informasi Admin
            </h2>

            <p className="text-[11px] text-slate-500 mt-1">
              Perbarui informasi akun administrator Gym 88.
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            className="space-y-3"
          >

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">

              {/* NAMA */}
              <div className="space-y-1">
                <label className="text-[11px] font-bold">
                  Nama Lengkap
                </label>

                <input
                  type="text"
                  required
                  value={profile.name}
                  onChange={(e) =>
                    setProfile({
                      ...profile,
                      name: e.target.value,
                    })
                  }
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5 text-xs font-medium outline-none focus:border-blue-500"
                />
              </div>

              {/* TELEPON */}
              <div className="space-y-1">
                <label className="text-[11px] font-bold">
                  Nomor Telepon / WhatsApp
                </label>

                <input
                  type="tel"
                  value={profile.phone}
                  onChange={(e) =>
                    setProfile({
                      ...profile,
                      phone: e.target.value,
                    })
                  }
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5 text-xs font-medium outline-none focus:border-blue-500"
                />
              </div>

              {/* GENDER */}
              <div className="space-y-1">
                <label className="text-[11px] font-bold">
                  Jenis Kelamin
                </label>

                <select
                  value={profile.gender}
                  onChange={(e) =>
                    setProfile({
                      ...profile,
                      gender: e.target.value,
                    })
                  }
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5 text-xs font-medium outline-none focus:border-blue-500"
                >
                  <option value="MALE">
                    Laki-laki
                  </option>

                  <option value="FEMALE">
                    Perempuan
                  </option>
                </select>
              </div>

              {/* EMAIL */}
              <div className="space-y-1">
                <label className="text-[11px] font-bold">
                  Alamat Email
                </label>

                <input
                  type="email"
                  disabled
                  value={profile.email}
                  className="w-full bg-slate-100 border border-slate-200 rounded-lg px-3 py-2.5 text-xs text-slate-400 cursor-not-allowed"
                />
              </div>

            </div>

            {/* ALAMAT */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold">
                Alamat Lengkap
              </label>

              <textarea
                rows={3}
                value={profile.address}
                onChange={(e) =>
                  setProfile({
                    ...profile,
                    address: e.target.value,
                  })
                }
                className="w-full bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs font-medium outline-none focus:border-blue-500 resize-none"
              />
            </div>

            {/* BUTTON SIMPAN */}
            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={saving}
                className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-5 py-2.5 rounded-lg text-xs flex items-center gap-2 shadow-sm disabled:opacity-60"
              >
                {saving ? (
                  <>
                    <LoaderCircle
                      size={15}
                      className="animate-spin"
                    />
                    Menyimpan...
                  </>
                ) : (
                  <>
                    <Save size={15} />
                    Simpan Perubahan
                  </>
                )}
              </button>
            </div>

          </form>
        </div>
      </div>
    </div>
  );
}
