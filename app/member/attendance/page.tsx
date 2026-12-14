"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useToast } from "@/components/ToastProvider";
import {
  GYM_LOCATION,
  calculateDistanceMeters,
  getGoogleMapsSearchUrl,
  getGoogleMapsDirectionsUrl,
} from "@/lib/gym-location";

interface MemberData {
  name: string;
  memberCode: string;
  phone: string;
  email: string;
  status?: string;
  membership?: {
    isActive: boolean;
    endDate: string;
  } | null;
}

interface LocationState {
  lat: number | null;
  lng: number | null;
  accuracy: number | null;
  distanceMeters: number | null;
  error: string | null;
  loading: boolean;
}

export default function MemberAttendancePage() {
  const { showToast } = useToast();

  const [memberInfo, setMemberInfo] = useState<MemberData | null>(null);
  const [isLoadingMember, setIsLoadingMember] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [checkInResult, setCheckInResult] = useState<any>(null);

  const [location, setLocation] = useState<LocationState>({
    lat: null,
    lng: null,
    accuracy: null,
    distanceMeters: null,
    error: null,
    loading: false,
  });

  const [stats, setStats] = useState({
    monthlyAttendance: 0,
    daysInMonth: 30,
  });

  const fetchAttendanceStats = useCallback(async (code: string) => {
    try {
      const res = await fetch(
        `/api/member/attendance/stats?memberCode=${encodeURIComponent(code)}`
      );
      const json = await res.json();
      if (json.success) {
        setStats({
          monthlyAttendance: json.data.monthlyAttendance,
          daysInMonth: json.data.daysInMonth,
        });
      }
    } catch (error) {
      console.error("Gagal mengambil statistik absensi:", error);
    }
  }, []);

  const detectCurrentLocation = useCallback(() => {
    if (typeof window === "undefined" || !navigator.geolocation) {
      setLocation((prev) => ({
        ...prev,
        loading: false,
        error: "Browser Anda tidak mendukung fitur lokasi GPS / Geolocation.",
      }));
      return;
    }

    setLocation((prev) => ({ ...prev, loading: true, error: null }));

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const accuracy = Math.round(pos.coords.accuracy);
        const distanceMeters = calculateDistanceMeters(
          lat,
          lng,
          GYM_LOCATION.lat,
          GYM_LOCATION.lng
        );

        setLocation({
          lat,
          lng,
          accuracy,
          distanceMeters,
          error: null,
          loading: false,
        });
      },
      (err) => {
        let message = "Gagal mendeteksi lokasi Anda.";
        if (err.code === err.PERMISSION_DENIED) {
          message =
            "Izin lokasi ditolak. Izinkan akses lokasi di browser/Google Maps lalu klik Deteksi Lokasi.";
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          message = "Informasi lokasi tidak tersedia saat ini. Pastikan GPS/lokasi aktif.";
        } else if (err.code === err.TIMEOUT) {
          message = "Waktu deteksi lokasi habis. Coba klik Deteksi Lokasi lagi.";
        }

        setLocation({
          lat: null,
          lng: null,
          accuracy: null,
          distanceMeters: null,
          error: message,
          loading: false,
        });
      },
      {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 0,
      }
    );
  }, []);

  // 1. Load Data Profil & Statistik Absensi dari Database (Tanpa fallback dummy)
  useEffect(() => {
    async function loadMemberData() {
      let targetCode = "";
      let targetEmail = "";

      const saved = localStorage.getItem("gym88_member_profile");
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (parsed.memberCode) targetCode = parsed.memberCode;
          else if (parsed.nim) targetCode = `GYM88-${parsed.nim}`;
          if (parsed.email) targetEmail = parsed.email;
        } catch (e) {
          console.error("Gagal memparsing localStorage:", e);
        }
      }

      if (!targetEmail && !targetCode) {
        setMemberInfo(null);
        setIsLoadingMember(false);
        return;
      }

      try {
        const query = targetEmail
          ? `email=${encodeURIComponent(targetEmail)}`
          : `memberCode=${encodeURIComponent(targetCode)}`;
        const res = await fetch(`/api/member/profile?${query}`);
        const json = await res.json();

        if (
          json.success &&
          json.data &&
          json.data.memberCode &&
          json.data.memberCode !== "-"
        ) {
          setMemberInfo(json.data);
          fetchAttendanceStats(json.data.memberCode);
        } else {
          setMemberInfo(null);
        }
      } catch (error) {
        console.error("Gagal memuat profil:", error);
        setMemberInfo(null);
      } finally {
        setIsLoadingMember(false);
      }
    }

    loadMemberData();
    detectCurrentLocation();
  }, [fetchAttendanceStats, detectCurrentLocation]);

  const isRegisteredMember = Boolean(
    memberInfo && memberInfo.memberCode && memberInfo.memberCode !== "GYM88-0000"
  );
  const hasActiveMembership =
    isRegisteredMember &&
    memberInfo?.status === "AKTIF" &&
    (memberInfo?.membership ? memberInfo.membership.isActive : false);

  const isWithinGymRadius =
    location.distanceMeters !== null &&
    location.distanceMeters <= GYM_LOCATION.maxRadiusMeters;

  // 2. Kirim Absensi Berbasis Lokasi
  const handleCheckIn = async () => {
    if (isSubmitting || !hasActiveMembership || !memberInfo) {
      showToast(
        "Anda harus terdaftar sebagai member aktif terlebih dahulu untuk melakukan absensi.",
        "error"
      );
      return;
    }

    if (location.lat === null || location.lng === null) {
      showToast(
        "Lokasi GPS belum terdeteksi. Klik 'Deteksi Lokasi Saya' terlebih dahulu.",
        "error"
      );
      detectCurrentLocation();
      return;
    }

    if (!isWithinGymRadius) {
      showToast(
        `Jarak Anda (${location.distanceMeters}m) masih di luar radius ${GYM_LOCATION.maxRadiusMeters}m dari ${GYM_LOCATION.name}.`,
        "error"
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/member/attendance/checkin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          memberCode: memberInfo.memberCode,
          latitude: location.lat,
          longitude: location.lng,
        }),
      });

      const json = await res.json();

      if (json.success) {
        showToast(json.message, "success");
        setCheckInResult(json.data);
        fetchAttendanceStats(memberInfo.memberCode);
      } else {
        showToast(json.message, "error");
      }
    } catch (error) {
      showToast("Gagal terhubung ke server presensi.", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetCheckIn = () => {
    setCheckInResult(null);
  };

  const userMapsUrl =
    location.lat !== null && location.lng !== null
      ? getGoogleMapsSearchUrl(location.lat, location.lng)
      : getGoogleMapsSearchUrl(GYM_LOCATION.lat, GYM_LOCATION.lng);

  const directionsMapsUrl =
    location.lat !== null && location.lng !== null
      ? getGoogleMapsDirectionsUrl(location.lat, location.lng)
      : getGoogleMapsSearchUrl(GYM_LOCATION.lat, GYM_LOCATION.lng);

  return (
    <div className="space-y-6 w-full pb-10 text-xs text-slate-700 font-sans">
      {/* Top Banner Header */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-3xl p-6 md:p-8 text-white shadow-md flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="space-y-1">
          <div className="inline-block bg-white/20 backdrop-blur-md px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider mb-2">
            Presensi Lokasi • {GYM_LOCATION.name}
          </div>
          <h1 className="text-2xl md:text-3xl font-black tracking-tight">
            Absen Kehadiran Berbasis Lokasi 📍
          </h1>
          <p className="text-blue-100 text-xs md:text-sm">
            Verifikasi posisi Anda di sekitar {GYM_LOCATION.name} (radius maks.{" "}
            {GYM_LOCATION.maxRadiusMeters}m) sebelum mencatat kehadiran.
          </p>
        </div>
        <Link
          href="/member/history"
          className="bg-white/10 hover:bg-white/20 text-white font-bold px-4 py-2.5 rounded-2xl text-xs transition border border-white/20 backdrop-blur-md flex items-center space-x-2 shrink-0"
        >
          <i className="fa-solid fa-clock-rotate-left"></i>
          <span>Lihat Riwayat Log</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Kolom Kiri: Panel Check-in & Verifikasi Lokasi */}
        <div className="lg:col-span-2 bg-white border border-slate-200 p-6 md:p-8 rounded-3xl shadow-xs flex flex-col items-center justify-center space-y-6 text-center">
          {isLoadingMember ? (
            <div className="py-12 text-slate-500 flex flex-col items-center space-y-2">
              <i className="fa-solid fa-spinner animate-spin text-2xl text-blue-600"></i>
              <span>Memeriksa status keanggotaan...</span>
            </div>
          ) : !isRegisteredMember ? (
            <div className="w-full max-w-md mx-auto bg-amber-50 border border-amber-200 rounded-3xl p-6 space-y-4">
              <div className="w-16 h-16 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center text-3xl mx-auto">
                <i className="fa-solid fa-user-lock"></i>
              </div>
              <div className="space-y-1.5">
                <h2 className="text-base font-black text-slate-900">
                  Belum Terdaftar Sebagai Member
                </h2>
                <p className="text-slate-600 text-xs leading-relaxed">
                  Fitur absensi kehadiran hanya dapat digunakan oleh anggota resmi{" "}
                  <strong>Gym 88</strong>. Silakan selesaikan pendaftaran member
                  terlebih dahulu.
                </p>
              </div>
              <div className="pt-2 flex flex-col sm:flex-row gap-2 justify-center">
                <Link
                  href="/member/register"
                  className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-5 py-2.5 rounded-xl transition shadow-xs inline-flex items-center justify-center space-x-2"
                >
                  <i className="fa-solid fa-user-plus"></i>
                  <span>Daftar Member Sekarang</span>
                </Link>
                <Link
                  href="/member/profile"
                  className="bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 font-bold px-5 py-2.5 rounded-xl transition inline-flex items-center justify-center"
                >
                  Cek Profil Akun
                </Link>
              </div>
            </div>
          ) : !hasActiveMembership ? (
            <div className="w-full max-w-md mx-auto bg-rose-50 border border-rose-200 rounded-3xl p-6 space-y-4">
              <div className="w-16 h-16 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center text-3xl mx-auto">
                <i className="fa-solid fa-calendar-xmark"></i>
              </div>
              <div className="space-y-1.5">
                <h2 className="text-base font-black text-slate-900">
                  Masa Aktif Membership Tidak Aktif
                </h2>
                <p className="text-slate-600 text-xs leading-relaxed">
                  Halo <strong>{memberInfo?.name}</strong> ({memberInfo?.memberCode}),
                  Anda belum memiliki paket aktif atau masa aktif membership Anda telah
                  berakhir. Perpanjang paket untuk membuka akses absensi.
                </p>
              </div>
              <div className="pt-2">
                <Link
                  href="/member/profile"
                  className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-6 py-2.5 rounded-xl transition shadow-xs inline-flex items-center justify-center space-x-2"
                >
                  <i className="fa-solid fa-rotate"></i>
                  <span>Perpanjang Masa Aktif</span>
                </Link>
              </div>
            </div>
          ) : (
            <>
              {/* Ringkasan Member */}
              <div className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-left">
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">
                    Nama Lengkap
                  </span>
                  <strong className="text-slate-900 text-xs truncate block">
                    {memberInfo?.name}
                  </strong>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">
                    Member Code
                  </span>
                  <strong className="text-blue-600 font-mono text-xs">
                    {memberInfo?.memberCode}
                  </strong>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">
                    No. WhatsApp
                  </span>
                  <strong className="text-slate-900 font-mono text-xs">
                    {memberInfo?.phone}
                  </strong>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">
                    Masa Aktif s/d
                  </span>
                  <strong className="text-emerald-600 text-xs truncate block">
                    {memberInfo?.membership?.endDate || "Aktif"}
                  </strong>
                </div>
              </div>

              {/* Panel Status Lokasi & Google Maps */}
              <div className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 md:p-5 text-left space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center space-x-2">
                    <i className="fa-solid fa-location-dot text-blue-600 text-sm"></i>
                    <span className="font-black text-slate-900 text-xs sm:text-sm">
                      Status Lokasi Google Maps / GPS
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {location.loading ? (
                      <span className="text-[10px] font-bold bg-blue-100 text-blue-700 px-2.5 py-1 rounded-full">
                        Mendeteksi lokasi...
                      </span>
                    ) : location.distanceMeters !== null ? (
                      <span
                        className={`text-[10px] font-bold px-2.5 py-1 rounded-full border ${
                          isWithinGymRadius
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-rose-50 text-rose-700 border-rose-200"
                        }`}
                      >
                        {isWithinGymRadius
                          ? `Dalam Radius (${location.distanceMeters}m / maks. ${GYM_LOCATION.maxRadiusMeters}m)`
                          : `Di Luar Radius (${location.distanceMeters}m / maks. ${GYM_LOCATION.maxRadiusMeters}m)`}
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold bg-amber-100 text-amber-800 px-2.5 py-1 rounded-full">
                        Lokasi Belum Terdeteksi
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={detectCurrentLocation}
                      disabled={location.loading}
                      className="bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 font-bold px-3 py-1 rounded-xl text-[11px] transition cursor-pointer flex items-center space-x-1"
                    >
                      <i
                        className={`fa-solid fa-crosshairs ${
                          location.loading ? "animate-spin" : ""
                        }`}
                      ></i>
                      <span>Deteksi Lokasi Saya</span>
                    </button>
                  </div>
                </div>

                {location.error ? (
                  <p className="text-rose-600 text-[11px] font-medium bg-rose-50 border border-rose-200 rounded-xl p-3">
                    {location.error}
                  </p>
                ) : location.lat !== null && location.lng !== null ? (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] text-slate-600 bg-white border border-slate-200/80 rounded-xl p-3">
                    <div>
                      <span className="text-slate-400 block text-[10px]">Koordinat Anda</span>
                      <strong className="font-mono text-slate-800">
                        {location.lat.toFixed(6)}, {location.lng.toFixed(6)}
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px]">Jarak ke {GYM_LOCATION.name}</span>
                      <strong className="text-slate-800">
                        {location.distanceMeters} meter
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px]">Akurasi GPS</span>
                      <strong className="text-slate-800">
                        ±{location.accuracy ?? "-"} meter
                      </strong>
                    </div>
                  </div>
                ) : (
                  <p className="text-slate-500 text-[11px]">
                    Izinkan akses lokasi pada browser Anda untuk mencocokkan posisi dengan{" "}
                    <strong>{GYM_LOCATION.name}</strong>.
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <a
                    href={userMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:text-blue-700 font-bold text-[11px] inline-flex items-center space-x-1.5 underline"
                  >
                    <i className="fa-solid fa-map-location-dot"></i>
                    <span>Lihat Titik Lokasi di Google Maps</span>
                  </a>
                  <a
                    href={directionsMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-slate-600 hover:text-slate-900 font-bold text-[11px] inline-flex items-center space-x-1.5 underline"
                  >
                    <i className="fa-solid fa-route"></i>
                    <span>Rute ke {GYM_LOCATION.name}</span>
                  </a>
                </div>
              </div>

              <div className="space-y-1.5">
                <h2 className="text-lg font-black text-slate-900">
                  Konfirmasi Kehadiran {GYM_LOCATION.name}
                </h2>
                <p className="text-slate-500 max-w-md mx-auto">
                  Pastikan Anda berada dalam radius {GYM_LOCATION.maxRadiusMeters} meter dari lokasi{" "}
                  {GYM_LOCATION.name} sebelum menekan tombol Check-In.
                </p>
              </div>

              {/* Area Tombol Check-In */}
              <div className="w-full max-w-sm mx-auto space-y-4">
                {checkInResult ? (
                  <div className="bg-emerald-50 border border-emerald-200 rounded-3xl p-6 space-y-4">
                    <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center text-3xl mx-auto shadow-xs">
                      <i className="fa-solid fa-circle-check"></i>
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-base font-black text-slate-900">
                        Absensi Berhasil Tercatat!
                      </h3>
                      <p className="text-slate-600 font-medium">
                        {checkInResult.memberName}
                      </p>
                      <p className="text-slate-500 text-[11px]">
                        Jam Masuk:{" "}
                        <strong className="text-slate-900">
                          {checkInResult.checkInTime} WIB
                        </strong>{" "}
                        • Jarak:{" "}
                        <strong className="text-emerald-700">
                          {checkInResult.distanceMeters}m
                        </strong>
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={handleResetCheckIn}
                        className="flex-1 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold py-2.5 rounded-xl transition cursor-pointer"
                      >
                        Tutup
                      </button>
                      <Link
                        href="/member/dashboard"
                        className="flex-1 bg-slate-900 hover:bg-slate-800 text-white font-bold py-2.5 rounded-xl transition text-center flex items-center justify-center"
                      >
                        Dashboard
                      </Link>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleCheckIn}
                    disabled={
                      isSubmitting ||
                      !hasActiveMembership ||
                      location.loading ||
                      !isWithinGymRadius
                    }
                    className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-black py-4 px-6 rounded-2xl shadow-md transition transform active:scale-95 flex items-center justify-center space-x-2 text-sm cursor-pointer"
                  >
                    {isSubmitting ? (
                      <>
                        <i className="fa-solid fa-spinner animate-spin"></i>
                        <span>Memverifikasi Lokasi & Menyimpan...</span>
                      </>
                    ) : (
                      <>
                        <i className="fa-solid fa-location-crosshairs text-base"></i>
                        <span>Check-In Lokasi Sekarang</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </>
          )}
        </div>

        {/* Kolom Kanan: Statistik & Petunjuk */}
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 p-6 rounded-3xl shadow-xs space-y-4">
            <h3 className="font-black text-sm text-slate-900 border-b border-slate-100 pb-3 flex items-center justify-between">
              <span>Status Presensi Bulan Ini</span>
              <i className="fa-solid fa-chart-pie text-blue-500"></i>
            </h3>

            <div className="space-y-3">
              <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-2xl flex items-center justify-between">
                <div className="space-y-0.5">
                  <span className="text-[11px] text-emerald-700 font-bold block">
                    Status Sesi Aktif
                  </span>
                  <span className="text-xl font-black text-emerald-600">
                    {stats.monthlyAttendance} Hari
                  </span>
                </div>
                <div className="w-10 h-10 bg-emerald-100 text-emerald-700 rounded-xl flex items-center justify-center text-lg font-black">
                  <i className="fa-solid fa-circle-check"></i>
                </div>
              </div>

              <div className="bg-blue-50 border border-blue-200 p-4 rounded-2xl flex items-center justify-between">
                <div className="space-y-0.5">
                  <span className="text-[11px] text-blue-700 font-bold block">
                    Total Kehadiran
                  </span>
                  <span className="text-xl font-black text-blue-900">
                    {stats.monthlyAttendance} / {stats.daysInMonth} Hari
                  </span>
                </div>
                <div className="w-10 h-10 bg-blue-100 text-blue-700 rounded-xl flex items-center justify-center text-lg font-black">
                  <i className="fa-solid fa-calendar-check"></i>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 p-6 rounded-3xl shadow-xs space-y-4">
            <h3 className="font-black text-sm text-slate-900 border-b border-slate-100 pb-3 flex items-center justify-between">
              <span>Petunjuk Absensi Lokasi</span>
              <i className="fa-solid fa-circle-question text-slate-400"></i>
            </h3>

            <ol className="space-y-3 text-slate-600 list-decimal pl-4 leading-relaxed">
              <li>
                Pastikan Anda sudah terdaftar sebagai member dan memiliki paket membership aktif.
              </li>
              <li>
                Aktifkan GPS / izin lokasi pada browser lalu klik{" "}
                <strong>Deteksi Lokasi Saya</strong> saat berada di {GYM_LOCATION.name}.
              </li>
              <li>
                Pastikan jarak berada dalam radius{" "}
                <strong>{GYM_LOCATION.maxRadiusMeters} meter</strong>, lalu tekan{" "}
                <strong>Check-In Lokasi Sekarang</strong>.
              </li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}