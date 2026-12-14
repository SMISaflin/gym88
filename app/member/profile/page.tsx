"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useToast } from "@/components/ToastProvider";

interface SnapPayOptions {
  onSuccess?: (result: Record<string, unknown>) => void;
  onPending?: (result: Record<string, unknown>) => void;
  onError?: (result: Record<string, unknown>) => void;
  onClose?: () => void;
}

interface SnapInstance {
  pay: (token: string, options?: SnapPayOptions) => void;
}

interface MembershipInfo {
  id: string;
  packageId: string;
  packageTitle: string;
  packageType: "DAILY" | "MONTHLY";
  startDate: string;
  endDate: string;
  isActive: boolean;
  remainingDays: number;
}

interface GymPackage {
  id: string;
  title: string;
  type: "DAILY" | "MONTHLY";
  price: number;
  durationDays: number;
}

interface ProfileState {
  id: string;
  name: string;
  memberCode: string;
  nim: string;
  phone: string;
  email: string;
  gender: string;
  joinedDate: string;
  status: string;
  membership: MembershipInfo | null;
}

async function fetchJsonSafely(url: string, init?: RequestInit) {
  const res = await fetch(url, init);
  const contentType = res.headers.get("content-type") || "";
  const rawText = await res.text();

  if (!contentType.includes("application/json")) {
    throw new Error(
      `Endpoint ${url} mengembalikan non-JSON (HTTP ${res.status}). Periksa route API-nya.`
    );
  }

  const parsed = JSON.parse(rawText);
  if (!res.ok) {
    throw new Error(parsed?.message || `Permintaan ke ${url} gagal (HTTP ${res.status}).`);
  }

  return parsed;
}

export default function MemberProfilePage() {
  const { showToast } = useToast();

  const [profile, setProfile] = useState<ProfileState>({
    id: "",
    name: "Memuat...",
    memberCode: "GYM88-0000",
    nim: "-",
    phone: "-",
    email: "-",
    gender: "Laki-laki",
    joinedDate: "-",
    status: "TIDAK AKTIF",
    membership: null,
  });

  const [packages, setPackages] = useState<GymPackage[]>([]);
  const [selectedPackageId, setSelectedPackageId] = useState<string>("");
  const [duration, setDuration] = useState<number>(1);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);

  // Muat script Midtrans Snap Sandbox
  useEffect(() => {
    const snapScriptUrl = "https://app.sandbox.midtrans.com/snap/snap.js";
    const clientKey = process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY || "";

    if (!document.querySelector(`script[src="${snapScriptUrl}"]`)) {
      const script = document.createElement("script");
      script.src = snapScriptUrl;
      script.setAttribute("data-client-key", clientKey);
      script.async = true;
      document.body.appendChild(script);
    }
  }, []);

  const loadProfileFromDB = useCallback(async () => {
    let queryParam = "";
    const saved = localStorage.getItem("gym88_member_profile");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.email) queryParam = `email=${encodeURIComponent(parsed.email)}`;
        else if (parsed.nim) queryParam = `memberCode=GYM88-${parsed.nim}`;
      } catch (e) {
        console.error("Gagal membaca localStorage:", e);
      }
    }

    try {
      setLoading(true);

      // Muat daftar paket aktif
      const pkgJson = await fetchJsonSafely("/api/packages");
      if (pkgJson.success && Array.isArray(pkgJson.data)) {
        setPackages(pkgJson.data);
        setSelectedPackageId((prev) => prev || pkgJson.data[0]?.id || "");
      }

      // Jika belum ada identitas member di localStorage, tandai belum terdaftar tanpa error
      if (!queryParam) {
        setProfile((prev) => ({
          ...prev,
          id: "",
          name: "Belum Terdaftar",
          memberCode: "-",
          status: "TIDAK AKTIF",
          membership: null,
        }));
        return;
      }

      const profileRes = await fetch(`/api/member/profile?${queryParam}`);
      if (profileRes.status === 404) {
        setProfile((prev) => ({
          ...prev,
          id: "",
          name: "Belum Terdaftar",
          memberCode: "-",
          status: "TIDAK AKTIF",
          membership: null,
        }));
        return;
      }

      const profileContentType = profileRes.headers.get("content-type") || "";
      const profileRawText = await profileRes.text();
      if (!profileContentType.includes("application/json")) {
        throw new Error(`Endpoint /api/member/profile mengembalikan non-JSON (HTTP ${profileRes.status}).`);
      }

      const profileJson = JSON.parse(profileRawText);
      if (!profileRes.ok) {
        throw new Error(profileJson?.message || "Gagal memuat profil member.");
      }

      if (profileJson.success && profileJson.data) {
        const data = profileJson.data;
        setProfile({
          id: data.id || "",
          name: data.name || "Member Gym 88",
          memberCode: data.memberCode || "GYM88-0012",
          nim: data.memberCode ? data.memberCode.replace("GYM88-", "") : "-",
          phone: data.phone || "-",
          email: data.email || "-",
          gender: data.gender === "FEMALE" || data.gender === "Perempuan" ? "Perempuan" : "Laki-laki",
          joinedDate: data.joinedDate || "-",
          status: data.status || "AKTIF",
          membership: data.membership || null,
        });
      }
    } catch (error: unknown) {
      console.error("Koneksi API Error:", error);
      const message = error instanceof Error ? error.message : "Terjadi kesalahan jaringan.";
      showToast(message, "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadProfileFromDB();
  }, [loadProfileFromDB]);

  const selectedPkg = packages.find((p) => p.id === selectedPackageId);
  const totalAmount = selectedPkg ? selectedPkg.price * duration : 0;

  // Simpan perpanjangan ke database setelah Midtrans sukses
  const saveExtensionToDB = async (paymentType: string) => {
    try {
      const json = await fetchJsonSafely("/api/member/membership/extend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          memberProfileId: profile.id,
          packageId: selectedPackageId,
          duration,
          paymentMethod: paymentType,
          amount: totalAmount,
        }),
      });

      if (json.success) {
        showToast("Masa aktif berhasil diperpanjang!", "success");
        await loadProfileFromDB();
      } else {
        showToast(json.message || "Gagal menyimpan perpanjangan.", "error");
      }
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Terjadi kesalahan saat memperbarui masa aktif.";
      showToast(message, "error");
    }
  };

  // Trigger Midtrans Snap untuk Perpanjangan
  const handleExtendWithMidtrans = async () => {
    if (!profile.id || !selectedPkg) {
      showToast("Pastikan Anda sudah terdaftar sebagai member dan memilih paket.", "error");
      return;
    }

    try {
      setProcessing(true);

      const snapJson = await fetchJsonSafely("/api/midtrans/token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: `EXT-${Date.now()}`,
          amount: totalAmount,
          customerName: profile.name,
          customerEmail: profile.email,
          customerPhone: profile.phone,
          itemName: `Perpanjang ${selectedPkg.title} (${duration}x)`,
        }),
      });

      const token = snapJson.token || snapJson.snapToken || snapJson.data?.token;

      if (!token) {
        showToast(snapJson.message || "Gagal mendapatkan token Midtrans.", "error");
        return;
      }

      const snapInstance = (window as unknown as { snap?: SnapInstance }).snap;
      if (snapInstance) {
        snapInstance.pay(token, {
          onSuccess: async (result) => {
            const method = typeof result?.payment_type === "string" ? result.payment_type : "TRANSFER";
            await saveExtensionToDB(method);
          },
          onPending: async (result) => {
            const method = typeof result?.payment_type === "string" ? result.payment_type : "TRANSFER";
            await saveExtensionToDB(method);
          },
          onError: () => {
            showToast("Pembayaran gagal.", "error");
          },
          onClose: () => {
            showToast("Popup pembayaran ditutup.", "error");
          },
        });
      } else {
        showToast("Midtrans Snap belum siap dimuat. Coba muat ulang halaman.", "error");
      }
    } catch (error: unknown) {
      console.error("Extend Midtrans Error:", error);
      const message = error instanceof Error ? error.message : "Gagal terhubung ke layanan pembayaran.";
      showToast(message, "error");
    } finally {
      setProcessing(false);
    }
  };

  const getInitials = (name: string) => {
    return name && name !== "Memuat..." && name !== "Belum Terdaftar"
      ? name
          .split(" ")
          .map((n) => n[0])
          .join("")
          .substring(0, 2)
          .toUpperCase()
      : "M8";
  };

  const isMemberActive =
    Boolean(profile.id) &&
    profile.status === "AKTIF" &&
    (profile.membership ? profile.membership.isActive : false);

  return (
    <div className="space-y-6 w-full text-xs text-slate-700 font-sans pb-10">
      {/* Header Section */}
      <div className="flex flex-wrap justify-between items-center gap-3 border-b border-slate-200/60 pb-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900">Profil Saya</h1>
          <p className="text-slate-500 text-xs">Informasi akun, status keanggotaan aktif, dan perpanjangan paket di Gym 88.</p>
        </div>
        <Link
          href="/member/attendance"
          className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-4 py-2.5 rounded-xl transition shadow-xs flex items-center space-x-2"
        >
          <i className="fa-solid fa-check-to-slot"></i>
          <span>Menu Absen Kehadiran</span>
        </Link>
      </div>

      {/* Banner Jika Belum Terdaftar Menjadi Member */}
      {!loading && !profile.id && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <span className="text-amber-900 font-medium">
            Akun ini belum terdaftar sebagai member Gym 88. Silakan daftar member terlebih dahulu untuk mengaktifkan masa aktif dan absensi.
          </span>
          <Link
            href="/member/register"
            className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-4 py-2 rounded-xl transition"
          >
            Daftar Member
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Kolom 1 & 2: Informasi Utama Profil */}
        <div className="lg:col-span-2 bg-white border border-slate-200 p-6 md:p-8 rounded-3xl shadow-xs space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-5">
            <div className="flex items-center space-x-4">
              <div className="w-16 h-16 bg-blue-600 text-white rounded-full flex items-center justify-center font-black text-2xl shadow-sm">
                {getInitials(profile.name)}
              </div>
              <div className="space-y-1">
                <h3 className="font-bold text-base text-slate-900">{profile.name}</h3>
                <p className="text-blue-600 font-mono font-bold text-xs">{profile.memberCode}</p>
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  <span
                    className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold inline-flex items-center gap-1 border ${
                      isMemberActive
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                        : "bg-rose-50 text-rose-700 border-rose-200"
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-full ${isMemberActive ? "bg-emerald-500" : "bg-rose-500"}`}></span>
                    {isMemberActive ? "MEMBER AKTIF" : "TIDAK AKTIF"}
                  </span>
                  {profile.membership && (
                    <span className="text-[10px] bg-blue-50 text-blue-700 border border-blue-200 px-2.5 py-0.5 rounded-full font-bold">
                      Aktif s/d {profile.membership.endDate}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <span className="text-slate-400 block mb-0.5 font-medium uppercase text-[10px]">ID Anggota (Member Code)</span>
                <span className="font-mono font-bold text-slate-900 text-sm">{profile.memberCode}</span>
              </div>
              <div>
                <span className="text-slate-400 block mb-0.5 font-medium uppercase text-[10px]">Jenis Kelamin</span>
                <span className="font-bold text-slate-900 text-sm">{profile.gender}</span>
              </div>
              <div>
                <span className="text-slate-400 block mb-0.5 font-medium uppercase text-[10px]">No. Handphone / WhatsApp</span>
                <span className="font-bold text-slate-900 text-sm">{profile.phone}</span>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <span className="text-slate-400 block mb-0.5 font-medium uppercase text-[10px]">Alamat Email</span>
                <span className="font-bold text-slate-900 text-sm">{profile.email}</span>
              </div>
              <div>
                <span className="text-slate-400 block mb-0.5 font-medium uppercase text-[10px]">Tanggal Bergabung</span>
                <span className="font-bold text-slate-900 text-sm">{profile.joinedDate}</span>
              </div>
              <div>
                <span className="text-slate-400 block mb-0.5 font-medium uppercase text-[10px]">Masa Aktif Berakhir</span>
                <span className={`font-bold text-sm ${isMemberActive ? "text-emerald-600" : "text-rose-600"}`}>
                  {profile.membership
                    ? `${profile.membership.endDate} (${profile.membership.remainingDays} hari lagi)`
                    : "Belum ada paket aktif"}
                </span>
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 flex justify-end">
            <Link
              href="/member/profile/edit"
              className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-6 py-2.5 rounded-xl transition shadow-sm flex items-center space-x-2"
            >
              <i className="fa-solid fa-pen-to-square"></i>
              <span>Edit Profil</span>
            </Link>
          </div>
        </div>

        {/* Kolom 3: Masa Aktif & Perpanjangan via Midtrans */}
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 p-6 rounded-3xl shadow-xs space-y-4">
            <h3 className="font-black text-sm text-slate-900 border-b border-slate-100 pb-3 flex items-center justify-between">
              <span>Status & Masa Aktif</span>
              <i className="fa-solid fa-calendar-check text-blue-500"></i>
            </h3>

            <div className="bg-blue-50/70 border border-blue-200 p-4 rounded-2xl space-y-2">
              <div className="flex justify-between items-center">
                <span className="font-black text-blue-900 text-xs">
                  {profile.membership?.packageTitle || "Regular Membership"}
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                    isMemberActive ? "bg-emerald-600 text-white" : "bg-rose-600 text-white"
                  }`}
                >
                  {isMemberActive ? "Aktif" : "Tidak Aktif"}
                </span>
              </div>
              {profile.membership ? (
                <div className="text-[11px] text-slate-600 space-y-1 pt-1">
                  <div>Mulai: <strong className="text-slate-800">{profile.membership.startDate}</strong></div>
                  <div>Berakhir: <strong className="text-slate-800">{profile.membership.endDate}</strong></div>
                  <div>Sisa Masa Aktif: <strong className="text-blue-700">{profile.membership.remainingDays} Hari</strong></div>
                </div>
              ) : (
                <p className="text-slate-600 text-[11px]">Daftar member atau pilih paket untuk mengaktifkan masa aktif.</p>
              )}
            </div>

            {/* Form Perpanjang Masa Aktif */}
            <div className="space-y-3 pt-2 border-t border-slate-100">
              <label className="block font-bold text-slate-700 text-[11px]">Perpanjang Masa Aktif</label>

              <select
                value={selectedPackageId}
                onChange={(e) => setSelectedPackageId(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-blue-600"
              >
                {packages.length > 0 ? (
                  packages.map((pkg) => (
                    <option key={pkg.id} value={pkg.id}>
                      {pkg.title} ({pkg.durationDays} Hari) - Rp {pkg.price.toLocaleString("id-ID")}
                    </option>
                  ))
                ) : (
                  <option value="">Memuat daftar paket...</option>
                )}
              </select>

              {selectedPkg?.type === "MONTHLY" && (
                <select
                  value={duration}
                  onChange={(e) => setDuration(Number(e.target.value))}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-blue-600"
                >
                  <option value={1}>1 Bulan ({selectedPkg.durationDays} Hari)</option>
                  <option value={3}>3 Bulan ({selectedPkg.durationDays * 3} Hari)</option>
                  <option value={6}>6 Bulan ({selectedPkg.durationDays * 6} Hari)</option>
                  <option value={12}>12 Bulan ({selectedPkg.durationDays * 12} Hari)</option>
                </select>
              )}

              <div className="flex justify-between items-center bg-slate-50 px-3 py-2 rounded-xl border border-slate-200">
                <span className="text-slate-500 font-medium">Total Bayar:</span>
                <span className="font-black text-blue-700 text-sm">Rp {totalAmount.toLocaleString("id-ID")}</span>
              </div>

              <button
                type="button"
                onClick={handleExtendWithMidtrans}
                disabled={processing || loading || !profile.id || !selectedPackageId}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-bold py-2.5 rounded-xl transition shadow-xs flex items-center justify-center space-x-2 cursor-pointer"
              >
                {processing ? (
                  <>
                    <i className="fa-solid fa-spinner animate-spin"></i>
                    <span>Memproses Midtrans...</span>
                  </>
                ) : (
                  <>
                    <i className="fa-solid fa-credit-card"></i>
                    <span>Perpanjang masa aktif</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Keamanan Akun Card */}
          <div className="bg-white border border-slate-200 p-6 rounded-3xl shadow-xs space-y-3">
            <h3 className="font-black text-sm text-slate-900 border-b border-slate-100 pb-3 flex items-center justify-between">
              <span>Keamanan Akun</span>
              <i className="fa-solid fa-shield-halved text-slate-400"></i>
            </h3>
            <Link
              href="/member/profile/security"
              className="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2.5 rounded-xl transition border border-slate-200 text-center flex items-center justify-center space-x-2"
            >
              <i className="fa-solid fa-lock text-slate-500"></i>
              <span>Ubah Password</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}