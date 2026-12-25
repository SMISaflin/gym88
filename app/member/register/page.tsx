"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useToast } from "@/components/ToastProvider";

declare global {
  interface Window {
    snap?: {
      pay: (
        token: string,
        options: {
          onSuccess?: (result: any) => void;
          onPending?: () => void;
          onError?: () => void;
          onClose?: () => void;
        }
      ) => void;
    };
  }
}

function checkIsDailyPackage(pkg: any): boolean {
  if (!pkg) return false;
  if (pkg.type === "DAILY" || pkg.isDaily === true) return true;
  const label = String(pkg.title || pkg.name || pkg.slug || "").toLowerCase();
  return label.includes("daily") || label.includes("harian");
}

function extractPhone(data: any): string {
  if (!data) return "";
  return (
    data.phone ||
    data.noHp ||
    data.no_hp ||
    data.phoneNumber ||
    data.whatsapp ||
    data.wa ||
    data.telp ||
    data.profile?.phone ||
    data.profile?.noHp ||
    ""
  );
}

function checkIsMembershipActive(data: any): boolean {
  if (!data) return false;

  const rawStatus = String(
    data.membershipStatus ||
      data.status ||
      data.memberStatus ||
      data.profile?.status ||
      ""
  ).toUpperCase();

  const explicitActive =
    data.isActive === true ||
    data.hasActiveMembership === true ||
    data.profile?.isActive === true ||
    ["ACTIVE", "AKTIF", "REGISTERED"].includes(rawStatus);

  const explicitInactive = [
    "INACTIVE",
    "EXPIRED",
    "NONAKTIF",
    "NON_ACTIVE",
    "TIDAK_AKTIF",
    "CANCELLED",
  ].includes(rawStatus);

  if (explicitInactive) return false;

  const endDateRaw =
    data.expiredAt ||
    data.endDate ||
    data.activeUntil ||
    data.membershipEndDate ||
    data.profile?.expiredAt ||
    data.profile?.endDate;

  if (endDateRaw) {
    const endDate = new Date(endDateRaw);
    if (!Number.isNaN(endDate.getTime())) {
      // Jika tanggal berakhir sudah lewat, dianggap tidak aktif
      if (endDate.getTime() < Date.now()) {
        return false;
      }
      return true;
    }
  }

  return explicitActive;
}

function formatDateID(dateStr?: string | null): string {
  if (!dateStr) return "-";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return String(dateStr);
  return d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default function MemberRegisterPage() {
  const { showToast } = useToast();
  const [currentStep, setCurrentStep] = useState(1);

  const [formData, setFormData] = useState({
    name: "",
    nim: "",
    phone: "",
    email: "",
    gender: "Laki-laki",
  });

  const [isMembershipActive, setIsMembershipActive] = useState(false);
  const [activeMembershipInfo, setActiveMembershipInfo] = useState<{
    packageName?: string;
    expiredAt?: string;
    memberCode?: string;
    status?: string;
  } | null>(null);
  const [isCheckingAccount, setIsCheckingAccount] = useState(true);

  const [availablePackages, setAvailablePackages] = useState<any[]>([]);
  const [selectedPackageId, setSelectedPackageId] = useState<string>("");
  const [duration, setDuration] = useState<number>(1);

  const [availablePT, setAvailablePT] = useState<any[]>([]);
  const [selectedPTId, setSelectedPTId] = useState<string>("");
  const [usePersonalTrainer, setUsePersonalTrainer] = useState(false);

  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    async function autofillRegisteredAccount() {
      setIsCheckingAccount(true);
      let queryParam = "";

      const savedProfile =
        localStorage.getItem("gym88_member_profile") ||
        localStorage.getItem("gym88_user");

      if (savedProfile) {
        try {
          const parsed = JSON.parse(savedProfile);
          const phoneValue = extractPhone(parsed);

          setFormData((prev) => ({
            name: parsed.name || parsed.fullName || prev.name,
            nim:
              parsed.nim ||
              (parsed.memberCode
                ? String(parsed.memberCode).replace(/^GYM88-/i, "")
                : prev.nim),
            phone: phoneValue || prev.phone,
            email: parsed.email || prev.email,
            gender:
              parsed.gender === "FEMALE" || parsed.gender === "Perempuan"
                ? "Perempuan"
                : parsed.gender === "MALE" || parsed.gender === "Laki-laki"
                ? "Laki-laki"
                : prev.gender,
          }));

          // Cek status awal dari localStorage sebagai fallback
          if (checkIsMembershipActive(parsed)) {
            setIsMembershipActive(true);
            setActiveMembershipInfo({
              packageName:
                parsed.packageName ||
                parsed.packageTitle ||
                parsed.package?.title ||
                parsed.package?.name,
              expiredAt:
                parsed.expiredAt || parsed.endDate || parsed.activeUntil,
              memberCode: parsed.memberCode,
              status: parsed.membershipStatus || parsed.status || "ACTIVE",
            });
          }

          if (parsed.email) {
            queryParam = `email=${encodeURIComponent(parsed.email)}`;
          } else if (parsed.memberCode) {
            queryParam = `memberCode=${encodeURIComponent(parsed.memberCode)}`;
          } else if (parsed.nim) {
            queryParam = `memberCode=GYM88-${encodeURIComponent(parsed.nim)}`;
          }
        } catch (e) {
          console.error("Gagal membaca localStorage:", e);
        }
      }

      try {
        const accountRes = await fetch(
          `/api/member/register/account${queryParam ? `?${queryParam}` : ""}`
        );

        if (accountRes.ok) {
          const accountJson = await accountRes.json();
          if (accountJson.success && accountJson.data) {
            const acc = accountJson.data;
            const apiPhone = extractPhone(acc);

            setFormData((prev) => ({
              name: acc.name || acc.fullName || prev.name,
              nim: acc.nim || prev.nim,
              phone: apiPhone || prev.phone,
              email: acc.email || prev.email,
              gender:
                acc.gender === "FEMALE" || acc.gender === "Perempuan"
                  ? "Perempuan"
                  : acc.gender === "MALE" || acc.gender === "Laki-laki"
                  ? "Laki-laki"
                  : prev.gender,
            }));

            // Sumber kebenaran utama status membership dari server
            const activeFromApi = checkIsMembershipActive(acc);
            setIsMembershipActive(activeFromApi);

            if (activeFromApi) {
              setActiveMembershipInfo({
                packageName:
                  acc.packageName ||
                  acc.packageTitle ||
                  acc.activePackage ||
                  acc.package?.title ||
                  acc.package?.name,
                expiredAt:
                  acc.expiredAt || acc.endDate || acc.activeUntil,
                memberCode: acc.memberCode || (acc.nim ? `GYM88-${acc.nim}` : undefined),
                status: acc.membershipStatus || acc.status || "ACTIVE",
              });
            } else {
              setActiveMembershipInfo(null);
            }
          }
        }
      } catch (error) {
        console.error("Gagal mengisi data otomatis akun:", error);
      } finally {
        setIsCheckingAccount(false);
      }
    }

    autofillRegisteredAccount();

    // Fetch Paket Gym dari database admin
    fetch("/api/packages")
      .then((res) => res.json())
      .then((json) => {
        if (json.success && Array.isArray(json.data) && json.data.length > 0) {
          setAvailablePackages(json.data);
          setSelectedPackageId(json.data[0].id);
        }
      })
      .catch(() => {
        showToast("Gagal memuat paket membership dari server.", "error");
      });

    // Fetch Personal Trainer dari database admin
    fetch("/api/trainers")
      .then((res) => res.json())
      .then((json) => {
        if (json.success && Array.isArray(json.data) && json.data.length > 0) {
          setAvailablePT(json.data);
          setSelectedPTId(json.data[0].id);
        }
      })
      .catch(() => {
        setAvailablePT([
          {
            id: "pt-standard",
            name: "Personal Trainer Profesional",
            pricePerMonth: 100000,
          },
        ]);
        setSelectedPTId("pt-standard");
      });
  }, [showToast]);

  const selectedPkg =
    availablePackages.find((p) => p.id === selectedPackageId) ||
    availablePackages[0] || {
      id: "",
      price: 0,
      title: "-",
      type: "MONTHLY",
      durationDays: 30,
    };

  const isDailyPkg = checkIsDailyPackage(selectedPkg);
  const safeDuration = Math.max(1, Number(duration) || 1);

  const unitDays = Number(selectedPkg.durationDays) || (isDailyPkg ? 1 : 30);
  const totalActiveDays = isDailyPkg ? safeDuration : safeDuration * unitDays;

  const selectedPT =
    availablePT.find((pt) => pt.id === selectedPTId) ||
    availablePT[0] || { pricePerMonth: 100000, name: "Personal Trainer" };

  const basePackagePrice = (Number(selectedPkg.price) || 0) * safeDuration;
  const ptFeePerMonth =
    Number(selectedPT.pricePerMonth || selectedPT.price) || 100000;
  const ptMultiplier = isDailyPkg
    ? Math.max(1, Math.ceil(safeDuration / 30))
    : safeDuration;
  const ptTotalFee = usePersonalTrainer ? ptFeePerMonth * ptMultiplier : 0;

  const totalPrice = basePackagePrice + ptTotalFee;
  const formattedTotalPrice = `Rp ${totalPrice.toLocaleString("id-ID")}`;

  const handleSelectPackage = (pkgId: string) => {
    if (isMembershipActive) return;
    setSelectedPackageId(pkgId);
    setDuration(1);
  };

  const handleDaysInput = (raw: string) => {
    if (isMembershipActive) return;
    const num = parseInt(raw, 10);
    if (Number.isNaN(num) || num < 1) {
      setDuration(1);
      return;
    }
    setDuration(Math.min(365, num));
  };

  const handleNextStep = () => {
    if (isMembershipActive) {
      showToast(
        "Akun Anda sudah terdaftar dan masih aktif. Form tidak dapat digunakan sampai status tidak aktif.",
        "warning"
      );
      return;
    }
    if (!formData.name.trim() || !formData.email.trim() || !formData.phone.trim()) {
      showToast("Nama lengkap, email, dan nomor WhatsApp wajib diisi!", "error");
      return;
    }
    setCurrentStep(2);
  };

  const handleFinalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isMembershipActive) {
      showToast(
        "Akun Anda masih memiliki membership aktif. Pendaftaran ulang belum dapat dilakukan.",
        "warning"
      );
      return;
    }
    setIsProcessing(true);

    try {
      const res = await fetch("/api/midtrans/token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          packageTitle: `${selectedPkg.title || selectedPkg.name} (${safeDuration} ${
            isDailyPkg ? "Hari" : "Bulan"
          }) ${usePersonalTrainer ? `+ ${selectedPT.name}` : ""}`,
          amount: totalPrice,
        }),
      });

      const data = await res.json();

      if (!data.success) {
        showToast(
          data.message || "Gagal mendapatkan token pembayaran Midtrans.",
          "error"
        );
        setIsProcessing(false);
        return;
      }

      if (window.snap) {
        window.snap.pay(data.snapToken, {
          onSuccess: async (result) => {
            showToast("Pembayaran berhasil diverifikasi!", "success");

            try {
              const saveRes = await fetch("/api/member/register", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  name: formData.name,
                  nim: formData.nim,
                  phone: formData.phone,
                  email: formData.email,
                  gender: formData.gender,
                  packageId: selectedPkg.id,
                  packageType: isDailyPkg ? "DAILY" : "MONTHLY",
                  duration: safeDuration,
                  durationDays: totalActiveDays,
                  usePersonalTrainer,
                  personalTrainerId: usePersonalTrainer ? selectedPTId : null,
                  paymentMethod: result.payment_type || "MIDTRANS_SNAP",
                  amount: totalPrice,
                }),
              });

              const saveJson = await saveRes.json();
              if (!saveJson.success) {
                showToast(`Gagal simpan DB: ${saveJson.message}`, "error");
                setIsProcessing(false);
                return;
              }

              const savedCode =
                saveJson.data?.profile?.memberCode || `GYM88-${formData.nim}`;
              const expiredAt =
                saveJson.data?.expiredAt ||
                saveJson.data?.endDate ||
                saveJson.data?.profile?.expiredAt ||
                new Date(
                  Date.now() + totalActiveDays * 24 * 60 * 60 * 1000
                ).toISOString();

              localStorage.setItem(
                "gym88_member_profile",
                JSON.stringify({
                  email: formData.email,
                  nim: savedCode.replace(/^GYM88-/i, ""),
                  memberCode: savedCode,
                  name: formData.name,
                  phone: formData.phone,
                  gender: formData.gender,
                  status: "ACTIVE",
                  isActive: true,
                  packageName: selectedPkg.title || selectedPkg.name,
                  expiredAt,
                })
              );

              setIsMembershipActive(true);
              setActiveMembershipInfo({
                packageName: selectedPkg.title || selectedPkg.name,
                expiredAt,
                memberCode: savedCode,
                status: "ACTIVE",
              });
            } catch (err) {
              console.error("Database Save Error:", err);
              showToast(
                "Terjadi kesalahan saat menyimpan data ke database.",
                "error"
              );
              setIsProcessing(false);
              return;
            }

            setCurrentStep(3);
            setIsProcessing(false);
          },
          onPending: () => {
            showToast("Menunggu pembayaran diselesaikan...", "warning");
            setIsProcessing(false);
          },
          onError: () => {
            showToast("Pembayaran gagal. Silakan coba lagi.", "error");
            setIsProcessing(false);
          },
          onClose: () => {
            showToast("Anda menutup halaman pembayaran.", "warning");
            setIsProcessing(false);
          },
        });
      } else {
        showToast(
          "Script Midtrans Snap belum siap. Coba muat ulang halaman.",
          "error"
        );
        setIsProcessing(false);
      }
    } catch (error) {
      showToast(
        "Terjadi kesalahan sistem saat menghubungi Midtrans.",
        "error"
      );
      setIsProcessing(false);
    }
  };

  const formDisabled = isMembershipActive || isCheckingAccount;

  return (
    <div className="space-y-6 w-full pb-10 text-xs text-slate-700 font-sans">
      <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-3xl p-6 md:p-8 text-white shadow-md flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="space-y-1">
          <div className="inline-block bg-white/20 backdrop-blur-md px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider mb-2">
            Pendaftaran Gym 88
          </div>
          <h1 className="text-2xl md:text-3xl font-black tracking-tight">
            Pendaftaran Member & Paket Latihan 💳
          </h1>
          <p className="text-blue-100 text-xs md:text-sm">
            Pilih paket harian atau bulanan, tentukan durasi, lalu selesaikan pembayaran via Midtrans Snap.
          </p>
        </div>
      </div>

      {/* Banner Peringatan Jika Sudah Terdaftar & Status Masih Aktif */}
      {isMembershipActive && currentStep !== 3 && (
        <div className="bg-amber-50 border border-amber-300 rounded-3xl p-5 md:p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-xs">
          <div className="flex items-start space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0 text-base">
              <i className="fa-solid fa-lock"></i>
            </div>
            <div className="space-y-1">
              <h3 className="font-black text-sm text-amber-900">
                Membership Anda Masih Aktif
              </h3>
              <p className="text-amber-800 text-xs">
                Akun ini sudah terdaftar
                {activeMembershipInfo?.packageName
                  ? ` pada paket ${activeMembershipInfo.packageName}`
                  : ""}
                {activeMembershipInfo?.expiredAt
                  ? ` hingga ${formatDateID(activeMembershipInfo.expiredAt)}`
                  : ""}
                . Form pendaftaran sementara dikunci hingga status membership Anda menjadi tidak aktif.
              </p>
            </div>
          </div>
          <Link
            href="/member/profile"
            className="bg-amber-600 hover:bg-amber-700 text-white font-bold px-5 py-2.5 rounded-2xl transition whitespace-nowrap shadow-xs flex items-center space-x-2"
          >
            <i className="fa-solid fa-id-card"></i>
            <span>Lihat Kartu Member</span>
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-slate-200 p-6 md:p-8 rounded-3xl shadow-xs space-y-6">
          <div className="grid grid-cols-3 gap-2 border-b border-slate-100 pb-6 text-center font-bold">
            <div
              className={`flex items-center justify-center space-x-2 pb-2 transition ${
                currentStep >= 1
                  ? "text-blue-600 border-b-2 border-blue-600"
                  : "text-slate-400"
              }`}
            >
              <span
                className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] ${
                  currentStep >= 1
                    ? "bg-blue-600 text-white"
                    : "bg-slate-100 text-slate-400"
                }`}
              >
                1
              </span>
              <span>Data Diri</span>
            </div>
            <div
              className={`flex items-center justify-center space-x-2 pb-2 transition ${
                currentStep >= 2
                  ? "text-blue-600 border-b-2 border-blue-600"
                  : "text-slate-400"
              }`}
            >
              <span
                className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] ${
                  currentStep >= 2
                    ? "bg-blue-600 text-white"
                    : "bg-slate-100 text-slate-400"
                }`}
              >
                2
              </span>
              <span>Pilih Paket & PT</span>
            </div>
            <div
              className={`flex items-center justify-center space-x-2 pb-2 transition ${
                currentStep >= 3
                  ? "text-blue-600 border-b-2 border-blue-600"
                  : "text-slate-400"
              }`}
            >
              <span
                className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] ${
                  currentStep >= 3
                    ? "bg-blue-600 text-white"
                    : "bg-slate-100 text-slate-400"
                }`}
              >
                3
              </span>
              <span>Selesai</span>
            </div>
          </div>

          {currentStep === 1 && (
            <div className="space-y-5">
              <div className="border-b border-slate-100 pb-3 flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-extrabold text-sm text-slate-900">
                    Data Diri Akun Terdaftar
                  </h3>
                  <p className="text-slate-500 text-xs">
                    {isMembershipActive
                      ? "Form dinonaktifkan karena status membership Anda masih aktif."
                      : "Terisi otomatis dari akun yang diregistrasi dan dapat disesuaikan bila diperlukan."}
                  </p>
                </div>
                {isCheckingAccount && (
                  <span className="text-[11px] font-bold text-blue-600 flex items-center space-x-1.5">
                    <i className="fa-solid fa-spinner animate-spin"></i>
                    <span>Memeriksa status...</span>
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">
                    Nama Lengkap <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    disabled={formDisabled}
                    placeholder="Contoh: Ahmad Fauzi"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    className="w-full bg-white border border-slate-300 rounded-xl px-4 py-2.5 text-slate-800 font-medium focus:outline-none focus:border-blue-600 disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">
                    No. Handphone / WhatsApp <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    disabled={formDisabled}
                    placeholder="Contoh: 08xxxxxxxxxx"
                    value={formData.phone}
                    onChange={(e) =>
                      setFormData({ ...formData, phone: e.target.value })
                    }
                    className="w-full bg-white border border-slate-300 rounded-xl px-4 py-2.5 text-slate-800 font-medium focus:outline-none focus:border-blue-600 disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">
                    Alamat Email <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="email"
                    disabled={formDisabled}
                    placeholder="nama@email.com"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData({ ...formData, email: e.target.value })
                    }
                    className="w-full bg-white border border-slate-300 rounded-xl px-4 py-2.5 text-slate-800 font-medium focus:outline-none focus:border-blue-600 disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">
                    Jenis Kelamin
                  </label>
                  <select
                    disabled={formDisabled}
                    value={formData.gender}
                    onChange={(e) =>
                      setFormData({ ...formData, gender: e.target.value })
                    }
                    className="w-full bg-white border border-slate-300 rounded-xl px-4 py-2.5 text-slate-800 font-medium focus:outline-none focus:border-blue-600 disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed"
                  >
                    <option value="Laki-laki">Laki-laki</option>
                    <option value="Perempuan">Perempuan</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end pt-4 border-t border-slate-100">
                <button
                  type="button"
                  disabled={formDisabled}
                  onClick={handleNextStep}
                  className="bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:text-slate-500 disabled:cursor-not-allowed text-white font-bold px-8 py-3 rounded-2xl transition shadow-xs flex items-center space-x-2 cursor-pointer"
                >
                  <span>
                    {isMembershipActive
                      ? "Sudah Terdaftar (Aktif)"
                      : "Lanjut Pilih Paket"}
                  </span>
                  <i
                    className={`fa-solid ${
                      isMembershipActive ? "fa-lock" : "fa-arrow-right"
                    }`}
                  ></i>
                </button>
              </div>
            </div>
          )}

          {currentStep === 2 && (
            <div className="space-y-6">
              <div className="border-b border-slate-100 pb-3">
                <h3 className="font-extrabold text-sm text-slate-900">
                  Pilih Paket Membership (Harian / Bulanan)
                </h3>
                <p className="text-slate-500 text-xs">
                  Pilih paket harian untuk menentukan jumlah hari kunjungan, atau paket bulanan untuk langganan bulanan.
                </p>
              </div>

              {/* Daftar Paket */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {availablePackages.map((pkg) => {
                  const isSelected = selectedPackageId === pkg.id;
                  const pkgIsDaily = checkIsDailyPackage(pkg);
                  return (
                    <div
                      key={pkg.id}
                      onClick={() => handleSelectPackage(pkg.id)}
                      className={`p-5 rounded-2xl border transition flex flex-col justify-between space-y-3 relative ${
                        formDisabled
                          ? "opacity-60 cursor-not-allowed bg-slate-50 border-slate-200"
                          : "cursor-pointer"
                      } ${
                        isSelected && !formDisabled
                          ? "bg-blue-50/50 border-blue-600 ring-2 ring-blue-600/20 shadow-xs"
                          : "bg-white border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <h4 className="font-black text-sm text-slate-900">
                              {pkg.title || pkg.name}
                            </h4>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                pkgIsDaily
                                  ? "bg-amber-100 text-amber-800"
                                  : "bg-blue-100 text-blue-800"
                              }`}
                            >
                              {pkgIsDaily ? "Harian" : "Bulanan"}
                            </span>
                          </div>
                          <input
                            type="radio"
                            name="packageOption"
                            disabled={formDisabled}
                            checked={isSelected}
                            onChange={() => handleSelectPackage(pkg.id)}
                            className="accent-blue-600 w-4 h-4 cursor-pointer disabled:cursor-not-allowed"
                          />
                        </div>
                        <div className="text-base font-black text-slate-900">
                          Rp {(Number(pkg.price) || 0).toLocaleString("id-ID")}{" "}
                          <span className="text-[10px] font-medium text-slate-500">
                            {pkgIsDaily ? "/ hari" : "/ bulan"}
                          </span>
                        </div>
                        <p className="text-slate-600 text-[11px]">
                          {pkg.description || "Akses fasilitas Gym 88"}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Pilihan Jumlah Hari (untuk Harian) atau Jumlah Bulan (untuk Bulanan) */}
              <div className="bg-slate-50 border border-slate-200 p-4 rounded-2xl space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="block text-slate-800 font-bold">
                    {isDailyPkg
                      ? "Pilih Jumlah Hari:"
                      : "Pilih Durasi Langganan (Bulan):"}
                  </label>
                  <span className="text-[11px] font-bold text-blue-700 bg-blue-100/80 px-2.5 py-0.5 rounded-full">
                    Masa Aktif: {totalActiveDays} Hari
                  </span>
                </div>

                {isDailyPkg ? (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {[1, 3, 7, 14].map((days) => (
                        <button
                          key={days}
                          type="button"
                          disabled={formDisabled}
                          onClick={() => setDuration(days)}
                          className={`py-2.5 rounded-xl font-bold transition border cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 ${
                            safeDuration === days
                              ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                              : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100"
                          }`}
                        >
                          {days} Hari
                        </button>
                      ))}
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1 border-t border-slate-200/70">
                      <span className="text-[11px] font-semibold text-slate-600">
                        Atau ketik jumlah hari sesuai kebutuhan:
                      </span>
                      <div className="flex items-center space-x-2">
                        <input
                          type="number"
                          min={1}
                          max={365}
                          disabled={formDisabled}
                          value={safeDuration}
                          onChange={(e) => handleDaysInput(e.target.value)}
                          className="w-24 bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-slate-900 font-bold text-xs focus:outline-none focus:border-blue-600 disabled:bg-slate-100 disabled:cursor-not-allowed"
                        />
                        <span className="text-xs font-bold text-slate-700">Hari</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-3">
                    {[1, 3, 6].map((months) => (
                      <button
                        key={months}
                        type="button"
                        disabled={formDisabled}
                        onClick={() => setDuration(months)}
                        className={`py-2.5 rounded-xl font-bold transition border cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 ${
                          safeDuration === months
                            ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                            : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100"
                        }`}
                      >
                        {months} Bulan
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Personal Trainer */}
              <div className="bg-indigo-50/60 border border-indigo-100 p-4 rounded-2xl space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-9 h-9 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
                      <i className="fa-solid fa-dumbbell text-sm"></i>
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-900 text-xs">
                        Tambah Personal Trainer (Opsional)
                      </h4>
                      <p className="text-[10px] text-slate-500">
                        Tarif ditarik langsung dari sistem admin
                      </p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    disabled={formDisabled}
                    checked={usePersonalTrainer}
                    onChange={(e) => setUsePersonalTrainer(e.target.checked)}
                    className="w-5 h-5 accent-indigo-600 cursor-pointer rounded-md disabled:cursor-not-allowed"
                  />
                </div>

                {usePersonalTrainer && availablePT.length > 0 && (
                  <div className="pt-2 border-t border-indigo-100 space-y-2">
                    <label className="block text-[11px] font-bold text-slate-700">
                      Pilih Personal Trainer:
                    </label>
                    <select
                      disabled={formDisabled}
                      value={selectedPTId}
                      onChange={(e) => setSelectedPTId(e.target.value)}
                      className="w-full bg-white border border-indigo-200 rounded-xl px-3 py-2 text-slate-900 font-medium text-xs focus:outline-none focus:border-indigo-600 disabled:bg-slate-100 disabled:cursor-not-allowed"
                    >
                      {availablePT.map((pt) => (
                        <option key={pt.id} value={pt.id}>
                          {pt.name} (+Rp{" "}
                          {(
                            pt.pricePerMonth ||
                            pt.price ||
                            100000
                          ).toLocaleString("id-ID")}
                          /bln)
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div className="flex justify-between pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setCurrentStep(1)}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold px-6 py-3 rounded-2xl transition cursor-pointer"
                >
                  Kembali
                </button>
                <button
                  type="button"
                  onClick={handleFinalSubmit}
                  disabled={isProcessing || formDisabled}
                  className="bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:text-slate-500 disabled:cursor-not-allowed text-white font-bold px-8 py-3 rounded-2xl transition shadow-xs flex items-center space-x-2 cursor-pointer"
                >
                  {isProcessing ? (
                    <>
                      <i className="fa-solid fa-spinner animate-spin"></i>
                      <span>Menghubungkan ke Midtrans...</span>
                    </>
                  ) : (
                    <>
                      <i className="fa-solid fa-lock"></i>
                      <span>
                        {isMembershipActive
                          ? "Membership Masih Aktif"
                          : "Bayar via Midtrans Snap"}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {currentStep === 3 && (
            <div className="text-center py-8 space-y-5">
              <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center text-4xl mx-auto shadow-md">
                <i className="fa-solid fa-circle-check"></i>
              </div>
              <div className="space-y-2">
                <h2 className="text-xl md:text-2xl font-black text-slate-900">
                  Pembayaran & Pendaftaran Berhasil!
                </h2>
                <p className="text-slate-500 max-w-md mx-auto">
                  Transaksi pembayaran via Midtrans berhasil diverifikasi dan tercatat di database
                  MySQL. Paket <strong>{selectedPkg.title || selectedPkg.name}</strong> Anda kini
                  aktif selama <strong>{totalActiveDays} hari</strong>.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row justify-center gap-3 pt-4">
                <Link
                  href="/member/profile"
                  className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-6 py-3 rounded-2xl transition shadow-sm flex items-center justify-center space-x-2"
                >
                  <i className="fa-solid fa-user"></i>
                  <span>Lihat Profil & Kartu Anggota</span>
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Ringkasan Pesanan */}
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 p-6 rounded-3xl shadow-xs space-y-4">
            <h3 className="font-black text-sm text-slate-900 border-b border-slate-100 pb-3 flex items-center justify-between">
              <span>Ringkasan Pesanan</span>
              <i className="fa-solid fa-receipt text-blue-500"></i>
            </h3>

            <div className="space-y-3 text-slate-600">
              <div className="flex justify-between border-b border-slate-50 pb-2">
                <span>Paket Dipilih:</span>
                <strong className="text-slate-900">
                  {selectedPkg.title || selectedPkg.name || "-"}
                </strong>
              </div>
              <div className="flex justify-between border-b border-slate-50 pb-2">
                <span>Tipe Paket:</span>
                <strong className="text-slate-900">
                  {isDailyPkg ? "Harian (Daily)" : "Bulanan (Monthly)"}
                </strong>
              </div>
              <div className="flex justify-between border-b border-slate-50 pb-2">
                <span>Jumlah Durasi:</span>
                <strong className="text-slate-900">
                  {safeDuration} {isDailyPkg ? "Hari" : `Bulan (${totalActiveDays} Hari)`}
                </strong>
              </div>
              <div className="flex justify-between border-b border-slate-50 pb-2">
                <span>Personal Trainer:</span>
                <strong
                  className={
                    usePersonalTrainer ? "text-indigo-600" : "text-slate-400"
                  }
                >
                  {usePersonalTrainer ? `${selectedPT.name}` : "Tidak"}
                </strong>
              </div>
              <div className="pt-2 flex justify-between items-center text-sm">
                <span className="font-black text-slate-900">Total Tagihan:</span>
                <span className="font-black text-blue-600 text-base">
                  {formattedTotalPrice}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}