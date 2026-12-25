"use client";

import { useState, useEffect, Suspense } from "react";
import { useParams, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarCheck,
  CalendarX,
  CheckCircle2,
  Clock,
  LoaderCircle,
  Mail,
  Phone,
  CalendarDays,
  UserCheck,
  UserX,
  TrendingUp,
  BadgeCheck,
  ClipboardList,
  AlertCircle,
} from "lucide-react";
import { useToast } from "@/components/ToastProvider";

interface AttendanceDetailItem {
  id: string;
  date: string;
  checkInTime: string;
  status: string;
  notes: string;
}

interface MemberDetailData {
  id: string;
  name: string;
  memberCode: string;
  phone: string;
  email: string;
  joinedDate: string;
  status: string;
  totalPresent: number;
  totalAbsent: number;
  attendances: AttendanceDetailItem[];
  absentDays: string[];
}

const monthsList: Record<string, string> = {
  "01": "Januari",
  "02": "Februari",
  "03": "Maret",
  "04": "April",
  "05": "Mei",
  "06": "Juni",
  "07": "Juli",
  "08": "Agustus",
  "09": "September",
  "10": "Oktober",
  "11": "November",
  "12": "Desember",
};

function getInitials(name?: string) {
  if (!name) return "M8";
  return name
    .split(" ")
    .filter(Boolean)
    .map((n) => n[0])
    .join("")
    .substring(0, 2)
    .toUpperCase();
}

// 1. Komponen Konten Utama
function AttendanceDetailContent() {
  const params = useParams();
  const searchParams = useSearchParams();
  const { showToast } = useToast();

  const memberId = params.id as string;
  const month = searchParams.get("month") || "10";
  const year = searchParams.get("year") || "2026";

  const [memberData, setMemberData] = useState<MemberDetailData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchMemberDetail() {
      try {
        setLoading(true);
        const res = await fetch(
          `/api/admin/attendance/${memberId}?month=${month}&year=${year}`,
          { cache: "no-store" }
        );
        const json = await res.json();

        if (json.success) {
          setMemberData(json.data);
        } else {
          showToast(
            json.message || "Gagal memuat detail kehadiran member.",
            "error"
          );
        }
      } catch (error) {
        showToast("Terjadi kesalahan koneksi ke server.", "error");
      } finally {
        setLoading(false);
      }
    }

    if (memberId) {
      fetchMemberDetail();
    }
  }, [memberId, month, year, showToast]);

  const totalDays = memberData
    ? memberData.totalPresent + memberData.totalAbsent
    : 0;
  const attendanceRate =
    totalDays > 0
      ? Math.round((memberData!.totalPresent / totalDays) * 100)
      : 0;

  return (
    <div className="space-y-6 w-full pb-10 text-slate-800 font-sans text-xs">
      {/* HERO HEADER */}
      <div className="bg-gradient-to-r from-blue-700 via-blue-800 to-indigo-800 rounded-3xl p-6 md:p-7 text-white shadow-md flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-start gap-3.5">
          <Link
            href="/admin/attendance"
            title="Kembali"
            className="w-10 h-10 bg-white/15 hover:bg-white/25 border border-white/20 rounded-2xl flex items-center justify-center text-white transition shrink-0 mt-0.5"
          >
            <ArrowLeft size={18} />
          </Link>
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 bg-white/15 backdrop-blur-md px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider">
              <CalendarDays size={12} />
              <span>
                Periode: {monthsList[month] || month} {year}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight">
              Detail Kehadiran Member
            </h1>
            <p className="text-blue-100 text-xs">
              Log masuk harian dan daftar ketidakhadiran member dalam satu bulan.
            </p>
          </div>
        </div>

        <Link
          href="/admin/attendance"
          className="bg-blue-600 hover:bg-blue-50 text-blue-900 font-bold px-4 py-2.5 rounded-2xl text-xs transition shadow-sm inline-flex items-center gap-2 shrink-0"
        >
          <ClipboardList size={14} />
          <span>Kembali ke Rekap</span>
        </Link>
      </div>

      {/* LOADING STATE */}
      {loading ? (
        <div className="bg-white border border-slate-200 rounded-3xl p-16 text-center text-slate-400">
          <div className="inline-flex flex-col items-center gap-2.5">
            <LoaderCircle size={26} className="animate-spin text-blue-600" />
            <p className="font-medium">
              Memuat data detail kehadiran dari database...
            </p>
          </div>
        </div>
      ) : memberData ? (
        <div className="space-y-6">
          {/* KARTU PROFIL MEMBER */}
          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white font-black text-xl flex items-center justify-center shadow-sm shrink-0">
                {getInitials(memberData.name)}
              </div>

              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[10px] font-mono bg-blue-50 text-blue-700 border border-blue-200 px-2.5 py-0.5 rounded-full font-bold">
                    {memberData.memberCode}
                  </span>
                  <span
                    className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold inline-flex items-center gap-1 border ${
                      memberData.status?.toUpperCase() === "AKTIF" ||
                      memberData.status?.toUpperCase() === "ACTIVE"
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                        : "bg-rose-50 text-rose-700 border-rose-200"
                    }`}
                  >
                    <BadgeCheck size={11} />
                    <span>{memberData.status}</span>
                  </span>
                </div>

                <h2 className="text-lg sm:text-xl font-black text-slate-900">
                  {memberData.name}
                </h2>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500">
                  <span className="inline-flex items-center gap-1.5">
                    <Phone size={12} className="text-slate-400" />
                    <strong className="text-slate-700">
                      {memberData.phone || "-"}
                    </strong>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Mail size={12} className="text-slate-400" />
                    <strong className="text-slate-700">
                      {memberData.email || "-"}
                    </strong>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays size={12} className="text-slate-400" />
                    Bergabung:{" "}
                    <strong className="text-slate-700">
                      {memberData.joinedDate || "-"}
                    </strong>
                  </span>
                </div>
              </div>
            </div>

            {/* Progress Kehadiran */}
            <div className="w-full lg:w-64 bg-slate-50 border border-slate-200/80 rounded-2xl p-4 space-y-2 shrink-0">
              <div className="flex justify-between items-center text-[11px]">
                <span className="font-bold text-slate-600 inline-flex items-center gap-1">
                  <TrendingUp size={13} className="text-blue-600" />
                  Rasio Kehadiran
                </span>
                <span className="font-black text-blue-700 text-sm">
                  {attendanceRate}%
                </span>
              </div>
              <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    attendanceRate >= 75
                      ? "bg-emerald-500"
                      : attendanceRate >= 40
                      ? "bg-amber-500"
                      : "bg-rose-500"
                  }`}
                  style={{ width: `${attendanceRate}%` }}
                />
              </div>
              <p className="text-[10px] text-slate-400">
                {memberData.totalPresent} hadir dari {totalDays} hari tercatat
              </p>
            </div>
          </div>

          {/* STATISTIK 3 KOLOM */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white border border-slate-200 p-5 rounded-2xl shadow-xs flex items-center justify-between">
              <div>
                <p className="text-[11px] font-medium text-slate-400">
                  Total Hadir
                </p>
                <p className="text-2xl font-black text-emerald-600 mt-0.5">
                  {memberData.totalPresent}{" "}
                  <span className="text-xs font-bold text-slate-400">Hari</span>
                </p>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <UserCheck size={20} />
              </div>
            </div>

            <div className="bg-white border border-slate-200 p-5 rounded-2xl shadow-xs flex items-center justify-between">
              <div>
                <p className="text-[11px] font-medium text-slate-400">
                  Tidak Hadir (Alpa)
                </p>
                <p className="text-2xl font-black text-rose-600 mt-0.5">
                  {memberData.totalAbsent}{" "}
                  <span className="text-xs font-bold text-slate-400">Hari</span>
                </p>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                <UserX size={20} />
              </div>
            </div>

            <div className="bg-white border border-slate-200 p-5 rounded-2xl shadow-xs flex items-center justify-between">
              <div>
                <p className="text-[11px] font-medium text-slate-400">
                  Persentase Hadir
                </p>
                <p className="text-2xl font-black text-blue-600 mt-0.5">
                  {attendanceRate}%
                </p>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <TrendingUp size={20} />
              </div>
            </div>
          </div>

          {/* GRID 2 KOLOM: LOG KEHADIRAN VS HARI ALPA */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Tabel Log Kehadiran Masuk */}
            <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-xs flex flex-col">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                    <CalendarCheck size={16} />
                  </div>
                  <div>
                    <h3 className="font-black text-sm text-slate-900">
                      Log Kehadiran Masuk
                    </h3>
                    <p className="text-[10px] text-slate-500">
                      {monthsList[month] || month} {year} •{" "}
                      {memberData.attendances.length} entri
                    </p>
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto flex-1">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-slate-500 border-b border-slate-100 uppercase text-[10px] font-black tracking-wider">
                      <th className="p-3.5">Tanggal</th>
                      <th className="p-3.5">Jam Masuk</th>
                      <th className="p-3.5">Status</th>
                      <th className="p-3.5">Keterangan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                    {memberData.attendances.length === 0 ? (
                      <tr>
                        <td
                          colSpan={4}
                          className="p-10 text-center text-slate-400"
                        >
                          <div className="inline-flex flex-col items-center gap-1.5">
                            <CalendarX size={24} className="text-slate-300" />
                            <span>
                              Tidak ada catatan kehadiran pada periode ini.
                            </span>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      memberData.attendances.map((att) => (
                        <tr
                          key={att.id}
                          className="hover:bg-slate-50/80 transition-colors"
                        >
                          <td className="p-3.5 font-bold text-slate-900 whitespace-nowrap">
                            {att.date}
                          </td>
                          <td className="p-3.5 font-mono text-slate-600 whitespace-nowrap">
                            <span className="inline-flex items-center gap-1">
                              <Clock size={11} className="text-slate-400" />
                              {att.checkInTime} WIB
                            </span>
                          </td>
                          <td className="p-3.5">
                            <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 rounded-full text-[10px] font-bold inline-flex items-center gap-1">
                              <CheckCircle2 size={10} />
                              {att.status}
                            </span>
                          </td>
                          <td className="p-3.5 text-slate-500">
                            {att.notes || "-"}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Daftar Hari Tidak Hadir / Alpa */}
            <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-xs flex flex-col">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
                    <CalendarX size={16} />
                  </div>
                  <div>
                    <h3 className="font-black text-sm text-slate-900">
                      Daftar Hari Tidak Hadir (Alpa)
                    </h3>
                    <p className="text-[10px] text-slate-500">
                      {memberData.absentDays.length} hari tidak tercatat hadir
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-5 flex-1">
                {memberData.absentDays.length === 0 ? (
                  <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-8 rounded-2xl text-center space-y-2">
                    <CheckCircle2
                      size={28}
                      className="text-emerald-600 mx-auto"
                    />
                    <p className="font-black text-sm">Kehadiran Sempurna!</p>
                    <p className="text-xs text-emerald-700">
                      Member ini selalu hadir penuh pada bulan{" "}
                      {monthsList[month] || month} {year}.
                    </p>
                  </div>
                ) : (
                  <div className="max-h-96 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2.5 pr-1">
                    {memberData.absentDays.map((day, idx) => (
                      <div
                        key={idx}
                        className="bg-rose-50/80 border border-rose-200/80 text-rose-900 px-3.5 py-2.5 rounded-2xl flex items-center justify-between gap-2"
                      >
                        <span className="font-mono font-bold text-xs inline-flex items-center gap-1.5">
                          <AlertCircle size={13} className="text-rose-500" />
                          {day}
                        </span>
                        <span className="text-[10px] bg-rose-200/80 text-rose-800 px-2 py-0.5 rounded-lg font-bold shrink-0">
                          Alpa
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-dashed border-slate-300 rounded-3xl p-16 text-center space-y-2">
          <AlertCircle size={28} className="text-slate-300 mx-auto" />
          <p className="font-bold text-slate-700 text-sm">
            Data member tidak ditemukan
          </p>
          <p className="text-slate-400 text-xs">
            Pastikan ID member valid dan coba kembali ke halaman rekapitulasi.
          </p>
        </div>
      )}
    </div>
  );
}

// 2. Export Default Komponen yang Dibungkus Suspense
export default function AdminMemberAttendanceDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[60vh] flex items-center justify-center text-slate-400 gap-2">
          <LoaderCircle size={20} className="animate-spin text-blue-600" />
          <span className="text-xs font-medium">Memuat halaman detail...</span>
        </div>
      }
    >
      <AttendanceDetailContent />
    </Suspense>
  );
}