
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
  const res = await fetch(url, {
    credentials: "include",
    cache: "no-store",
    ...init,
  });

  const contentType = res.headers.get("content-type") || "";
  const rawText = await res.text();

  if (!contentType.includes("application/json")) {
    throw new Error(
      `Endpoint ${url} mengembalikan non-JSON (HTTP ${res.status}).`
    );
  }

  const parsed = JSON.parse(rawText);

  if (!res.ok) {
    const error = new Error(
      parsed?.message || `Permintaan gagal (HTTP ${res.status}).`
    );
    (error as Error & { status?: number }).status = res.status;
    throw error;
  }

  return parsed;
}

export default function MemberProfilePage() {
  const { showToast } = useToast();

  const [profile, setProfile] = useState<ProfileState>({
    id: "",
    name: "Memuat...",
    memberCode: "-",
    nim: "-",
    phone: "-",
    email: "-",
    gender: "Laki-laki",
    joinedDate: "-",
    status: "TIDAK AKTIF",
    membership: null,
  });

  const [packages, setPackages] = useState<GymPackage[]>([]);
  const [selectedPackageId, setSelectedPackageId] = useState("");
  const [duration, setDuration] = useState(1);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [snapReady, setSnapReady] = useState(false);

  // ==========================================
  // LOAD MIDTRANS SNAP
  // ==========================================
  useEffect(() => {
    const snapScriptUrl =
      "https://app.sandbox.midtrans.com/snap/snap.js";

    const clientKey =
      process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY || "";

    if (!clientKey) {
      console.error("MIDTRANS CLIENT KEY belum dikonfigurasi.");
      return;
    }

    const existingScript = document.querySelector(
      `script[src="${snapScriptUrl}"]`
    ) as HTMLScriptElement | null;

    if (existingScript) {
      if ((window as any).snap) {
        setSnapReady(true);
      } else {
        existingScript.addEventListener(
          "load",
          () => setSnapReady(true),
          { once: true }
        );
      }
      return;
    }

    const script = document.createElement("script");

    script.src = snapScriptUrl;
    script.setAttribute("data-client-key", clientKey);
    script.async = true;

    script.onload = () => setSnapReady(true);

    script.onerror = () => {
      showToast("Gagal memuat layanan pembayaran Midtrans.", "error");
    };

    document.body.appendChild(script);

    return () => {
      script.onload = null;
      script.onerror = null;
    };
  }, [showToast]);

  // ==========================================
  // LOAD PROFILE FROM DATABASE
  // ==========================================
  const loadProfileFromDB = useCallback(async () => {
    try {
      setLoading(true);

      // Ambil daftar paket
      const pkgJson = await fetchJsonSafely("/api/packages");

      if (pkgJson.success && Array.isArray(pkgJson.data)) {
        setPackages(pkgJson.data);

        setSelectedPackageId((prev) => {
          if (
            prev &&
            pkgJson.data.some((pkg: GymPackage) => pkg.id === prev)
          ) {
            return prev;
          }

          return pkgJson.data[0]?.id || "";
        });
      }

      // Identitas diambil dari cookie session server
      const profileJson = await fetchJsonSafely(
        "/api/member/profile",
        {
          method: "GET",
        }
      );

      if (!profileJson.success || !profileJson.data) {
        throw new Error("Data profil member tidak ditemukan.");
      }

      const data = profileJson.data;

      setProfile({
        id: data.id || "",
        name: data.name || "Member Gym 88",
        memberCode: data.memberCode || "-",
        nim: data.memberCode
          ? data.memberCode.replace("GYM88-", "")
          : "-",
        phone: data.phone || "-",
        email: data.email || "-",
        gender:
          data.gender === "FEMALE" ||
          data.gender === "Perempuan"
            ? "Perempuan"
            : "Laki-laki",
        joinedDate: data.joinedDate || "-",
        status: data.status || "TIDAK AKTIF",
        membership: data.membership || null,
      });
    } catch (error: unknown) {
      console.error("Load Member Profile Error:", error);

      const status = (
        error as Error & { status?: number }
      )?.status;

      if (status === 404) {
        setProfile((prev) => ({
          ...prev,
          id: "",
          name: "Belum Terdaftar",
          memberCode: "-",
          nim: "-",
          status: "TIDAK AKTIF",
          membership: null,
        }));
      } else if (status === 401) {
        showToast("Sesi login berakhir. Silakan login kembali.", "error");
      } else {
        const message =
          error instanceof Error
            ? error.message
            : "Gagal memuat profil member.";

        showToast(message, "error");
      }
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadProfileFromDB();
  }, [loadProfileFromDB]);

  // ==========================================
  // PACKAGE CALCULATION
  // ==========================================
  const selectedPkg = packages.find(
    (pkg) => pkg.id === selectedPackageId
  );

  const totalAmount = selectedPkg
    ? selectedPkg.price * duration
    : 0;

  // ==========================================
  // SAVE MEMBERSHIP EXTENSION
  // ==========================================
  const saveExtensionToDB = async (paymentType: string) => {
    try {
      const json = await fetchJsonSafely(
        "/api/member/membership/extend",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            memberProfileId: profile.id,
            packageId: selectedPackageId,
            duration,
            paymentMethod: paymentType,
            amount: totalAmount,
          }),
        }
      );

      if (json.success) {
        showToast(
          "Masa aktif berhasil diperpanjang!",
          "success"
        );

        await loadProfileFromDB();
      } else {
        showToast(
          json.message || "Gagal menyimpan perpanjangan.",
          "error"
        );
      }
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan saat memperbarui masa aktif.";

      showToast(message, "error");
    }
  };

  // ==========================================
  // MIDTRANS PAYMENT
  // ==========================================
  const handleExtendWithMidtrans = async () => {
    if (!profile.id || !selectedPkg) {
      showToast(
        "Pastikan Anda sudah terdaftar sebagai member dan memilih paket.",
        "error"
      );
      return;
    }

    if (!snapReady) {
      showToast(
        "Midtrans belum siap. Silakan coba beberapa saat lagi.",
        "error"
      );
      return;
    }

    try {
      setProcessing(true);

      const snapJson = await fetchJsonSafely(
        "/api/midtrans/token",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            orderId: `EXT-${Date.now()}`,
            amount: totalAmount,
            customerName: profile.name,
            customerEmail: profile.email,
            customerPhone: profile.phone,
            itemName: `Perpanjang ${selectedPkg.title} (${duration}x)`,
          }),
        }
      );

      const token =
        snapJson.token ||
        snapJson.snapToken ||
        snapJson.data?.token;

      if (!token) {
        showToast(
          snapJson.message || "Gagal mendapatkan token Midtrans.",
          "error"
        );
        return;
      }

      const snapInstance = (
        window as unknown as { snap?: SnapInstance }
      ).snap;

      if (!snapInstance) {
        showToast("Midtrans Snap belum tersedia.", "error");
        return;
      }

      snapInstance.pay(token, {
        onSuccess: async (result) => {
          const method =
            typeof result?.payment_type === "string"
              ? result.payment_type
              : "TRANSFER";

          await saveExtensionToDB(method);
        },

        onPending: () => {
          showToast(
            "Pembayaran sedang menunggu konfirmasi. Masa aktif belum diperpanjang.",
            "info"
          );
        },

        onError: () => {
          showToast("Pembayaran gagal.", "error");
        },

        onClose: () => {
          showToast("Popup pembayaran ditutup.", "info");
        },
      });
    } catch (error: unknown) {
      console.error("Extend Midtrans Error:", error);

      const message =
        error instanceof Error
          ? error.message
          : "Gagal terhubung ke layanan pembayaran.";

      showToast(message, "error");
    } finally {
      setProcessing(false);
    }
  };

  // ==========================================
  // HELPER
  // ==========================================
  const getInitials = (name: string) => {
    return name &&
      name !== "Memuat..." &&
      name !== "Belum Terdaftar"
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
    Boolean(profile.membership?.isActive);

  // ==========================================
  // RENDER
  // ==========================================
  return (
    <div className="w-full space-y-6 pb-10 font-sans text-xs text-slate-700">

      {/* HEADER */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/60 pb-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900">
            Profil Saya
          </h1>

          <p className="text-xs text-slate-500">
            Informasi akun, status keanggotaan aktif, dan perpanjangan paket di Gym 88.
          </p>
        </div>

        <Link
          href="/member/attendance"
          className="flex items-center space-x-2 rounded-xl bg-blue-600 px-4 py-2.5 font-bold text-white shadow-sm transition hover:bg-blue-700"
        >
          <i className="fa-solid fa-check-to-slot" />
          <span>Menu Absen Kehadiran</span>
        </Link>
      </div>

      {/* LOADING */}
      {loading && (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <i className="fa-solid fa-spinner animate-spin text-2xl text-blue-600" />
          <p className="mt-3 font-semibold text-slate-500">
            Memuat informasi profil...
          </p>
        </div>
      )}

      {/* NOT REGISTERED */}
      {!loading && !profile.id && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <span className="font-medium text-amber-900">
            Akun ini belum terdaftar sebagai member Gym 88. Silakan daftar member terlebih dahulu.
          </span>

          <Link
            href="/member/register"
            className="rounded-xl bg-blue-600 px-4 py-2 font-bold text-white transition hover:bg-blue-700"
          >
            Daftar Member
          </Link>
        </div>
      )}

      {/* PROFILE CONTENT */}
      {!loading && profile.id && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">

          {/* PROFILE INFORMATION */}
          <div className="space-y-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm md:p-8 lg:col-span-2">

            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-5">
              <div className="flex items-center space-x-4">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-blue-600 text-2xl font-black text-white shadow-sm">
                  {getInitials(profile.name)}
                </div>

                <div className="space-y-1">
                  <h3 className="text-base font-bold text-slate-900">
                    {profile.name}
                  </h3>

                  <p className="font-mono text-xs font-bold text-blue-600">
                    {profile.memberCode}
                  </p>

                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
                        isMemberActive
                          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                          : "border-rose-200 bg-rose-50 text-rose-700"
                      }`}
                    >
                      <span
                        className={`h-2 w-2 rounded-full ${
                          isMemberActive
                            ? "bg-emerald-500"
                            : "bg-rose-500"
                        }`}
                      />
                      {isMemberActive
                        ? "MEMBER AKTIF"
                        : "TIDAK AKTIF"}
                    </span>

                    {profile.membership && (
                      <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[10px] font-bold text-blue-700">
                        Aktif s/d {profile.membership.endDate}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* PERSONAL DATA */}
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="space-y-4">
                <div>
                  <span className="mb-0.5 block text-[10px] font-medium uppercase text-slate-400">
                    ID Anggota (Member Code)
                  </span>
                  <span className="font-mono text-sm font-bold text-slate-900">
                    {profile.memberCode}
                  </span>
                </div>

                <div>
                  <span className="mb-0.5 block text-[10px] font-medium uppercase text-slate-400">
                    Jenis Kelamin
                  </span>
                  <span className="text-sm font-bold text-slate-900">
                    {profile.gender}
                  </span>
                </div>

                <div>
                  <span className="mb-0.5 block text-[10px] font-medium uppercase text-slate-400">
                    No. Handphone / WhatsApp
                  </span>
                  <span className="text-sm font-bold text-slate-900">
                    {profile.phone}
                  </span>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <span className="mb-0.5 block text-[10px] font-medium uppercase text-slate-400">
                    Alamat Email
                  </span>
                  <span className="break-all text-sm font-bold text-slate-900">
                    {profile.email}
                  </span>
                </div>

                <div>
                  <span className="mb-0.5 block text-[10px] font-medium uppercase text-slate-400">
                    Tanggal Bergabung
                  </span>
                  <span className="text-sm font-bold text-slate-900">
                    {profile.joinedDate}
                  </span>
                </div>

                <div>
                  <span className="mb-0.5 block text-[10px] font-medium uppercase text-slate-400">
                    Masa Aktif Berakhir
                  </span>
                  <span
                    className={`text-sm font-bold ${
                      isMemberActive
                        ? "text-emerald-600"
                        : "text-rose-600"
                    }`}
                  >
                    {profile.membership
                      ? `${profile.membership.endDate} (${profile.membership.remainingDays} hari lagi)`
                      : "Belum ada paket aktif"}
                  </span>
                </div>
              </div>
            </div>

            {/* EDIT PROFILE */}
            <div className="flex justify-end border-t border-slate-100 pt-4">
              <Link
                href="/member/profile/edit"
                className="flex items-center space-x-2 rounded-xl bg-blue-600 px-6 py-2.5 font-bold text-white shadow-sm transition hover:bg-blue-700"
              >
                <i className="fa-solid fa-pen-to-square" />
                <span>Edit Profil</span>
              </Link>
            </div>
          </div>

          {/* MEMBERSHIP */}
          <div className="space-y-6">

            <div className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="flex items-center justify-between border-b border-slate-100 pb-3 text-sm font-black text-slate-900">
                <span>Status & Masa Aktif</span>
                <i className="fa-solid fa-calendar-check text-blue-500" />
              </h3>

              <div className="space-y-2 rounded-2xl border border-blue-200 bg-blue-50/70 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black text-blue-900">
                    {profile.membership?.packageTitle ||
                      "Regular Membership"}
                  </span>

                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold text-white ${
                      isMemberActive
                        ? "bg-emerald-600"
                        : "bg-rose-600"
                    }`}
                  >
                    {isMemberActive ? "Aktif" : "Tidak Aktif"}
                  </span>
                </div>

                {profile.membership ? (
                  <div className="space-y-1 pt-1 text-[11px] text-slate-600">
                    <div>
                      Mulai:{" "}
                      <strong className="text-slate-800">
                        {profile.membership.startDate}
                      </strong>
                    </div>

                    <div>
                      Berakhir:{" "}
                      <strong className="text-slate-800">
                        {profile.membership.endDate}
                      </strong>
                    </div>

                    <div>
                      Sisa Masa Aktif:{" "}
                      <strong className="text-blue-700">
                        {profile.membership.remainingDays} Hari
                      </strong>
                    </div>
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-600">
                    Daftar member atau pilih paket untuk mengaktifkan masa aktif.
                  </p>
                )}
              </div>

              {/* EXTENSION FORM */}
              <div className="space-y-3 border-t border-slate-100 pt-2">
                <label className="block text-[11px] font-bold text-slate-700">
                  Perpanjang Masa Aktif
                </label>

                <select
                  value={selectedPackageId}
                  onChange={(e) => {
                    setSelectedPackageId(e.target.value);
                    setDuration(1);
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 outline-none focus:border-blue-600"
                >
                  {packages.length > 0 ? (
                    packages.map((pkg) => (
                      <option key={pkg.id} value={pkg.id}>
                        {pkg.title} ({pkg.durationDays} Hari) - Rp{" "}
                        {pkg.price.toLocaleString("id-ID")}
                      </option>
                    ))
                  ) : (
                    <option value="">
                      Tidak ada paket tersedia
                    </option>
                  )}
                </select>

                {selectedPkg?.type === "MONTHLY" && (
                  <select
                    value={duration}
                    onChange={(e) =>
                      setDuration(Number(e.target.value))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 outline-none focus:border-blue-600"
                  >
                    <option value={1}>
                      1 Bulan ({selectedPkg.durationDays} Hari)
                    </option>
                    <option value={3}>
                      3 Bulan ({selectedPkg.durationDays * 3} Hari)
                    </option>
                    <option value={6}>
                      6 Bulan ({selectedPkg.durationDays * 6} Hari)
                    </option>
                    <option value={12}>
                      12 Bulan ({selectedPkg.durationDays * 12} Hari)
                    </option>
                  </select>
                )}

                <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                  <span className="font-medium text-slate-500">
                    Total Bayar:
                  </span>
                  <span className="text-sm font-black text-blue-700">
                    Rp {totalAmount.toLocaleString("id-ID")}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleExtendWithMidtrans}
                  disabled={
                    processing ||
                    loading ||
                    !profile.id ||
                    !selectedPackageId ||
                    !snapReady
                  }
                  className="flex w-full cursor-pointer items-center justify-center space-x-2 rounded-xl bg-blue-600 py-2.5 font-bold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                >
                  {processing ? (
                    <>
                      <i className="fa-solid fa-spinner animate-spin" />
                      <span>Memproses Midtrans...</span>
                    </>
                  ) : !snapReady ? (
                    <span>Memuat pembayaran...</span>
                  ) : (
                    <>
                      <i className="fa-solid fa-credit-card" />
                      <span>Perpanjang Masa Aktif</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* ACCOUNT SECURITY */}
            <div className="space-y-3 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="flex items-center justify-between border-b border-slate-100 pb-3 text-sm font-black text-slate-900">
                <span>Keamanan Akun</span>
                <i className="fa-solid fa-shield-halved text-slate-400" />
              </h3>

              <Link
                href="/member/profile/security"
                className="flex w-full items-center justify-center space-x-2 rounded-xl border border-slate-200 bg-slate-100 py-2.5 font-bold text-slate-700 transition hover:bg-slate-200"
              >
                <i className="fa-solid fa-lock text-slate-500" />
                <span>Ubah Password</span>
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
