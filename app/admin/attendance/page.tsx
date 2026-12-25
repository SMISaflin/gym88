"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import {
  CalendarCheck,
  CalendarDays,
  Home,
  Users,
  TrendingUp,
  Search,
  X,
  Eye,
  LoaderCircle,
  FolderOpen,
  ChevronsLeft,
  ChevronLeft,
  ChevronRight,
  ChevronsRight,
  CheckCircle2,
  Clock,
  Activity,
} from "lucide-react";
import { useToast } from "@/components/ToastProvider";

interface AttendanceRecord {
  id: string;
  memberName: string;
  memberCode: string;
  date: string;
  checkInTime: string;
  status: string;
  notes: string;
}

interface MemberSummary {
  id: string;
  name: string;
  memberCode: string;
  phone: string;
  totalPresent: number;
  joinedDate: string;
  absentDays: string[];
}

const monthsList = [
  { value: "01", label: "Januari" },
  { value: "02", label: "Februari" },
  { value: "03", label: "Maret" },
  { value: "04", label: "April" },
  { value: "05", label: "Mei" },
  { value: "06", label: "Juni" },
  { value: "07", label: "Juli" },
  { value: "08", label: "Agustus" },
  { value: "09", label: "September" },
  { value: "10", label: "Oktober" },
  { value: "11", label: "November" },
  { value: "12", label: "Desember" },
];

const yearsList = ["2024", "2025", "2026", "2027"];

function extractTotalPresent(m: any): number {
  const candidates = [
    m?.totalPresent,
    m?.totalHadir,
    m?.presentCount,
    m?.attendanceCount,
    m?.totalAttendance,
    m?.total_hadir,
    m?.total_present,
    m?.hadir,
    m?.present,
    Array.isArray(m?.attendances) ? m.attendances.length : undefined,
    m?._count?.attendances,
  ];

  for (const val of candidates) {
    const num = Number(val);
    if (!Number.isNaN(num) && num >= 0 && val !== undefined && val !== null) {
      return num;
    }
  }
  return 0;
}

export default function AdminAttendancePage() {
  const { showToast } = useToast();

  // Inisialisasi langsung bulan & tahun sekarang
  const [selectedMonth, setSelectedMonth] = useState(() =>
    (new Date().getMonth() + 1).toString().padStart(2, "0")
  );
  const [selectedYear, setSelectedYear] = useState(() =>
    new Date().getFullYear().toString()
  );

  const [todayLogs, setTodayLogs] = useState<AttendanceRecord[]>([]);
  const [membersSummary, setMembersSummary] = useState<MemberSummary[]>([]);
  const [loading, setLoading] = useState(true);

  // Search dan pagination
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // Fetch data presensi
  const fetchAttendanceData = useCallback(async () => {
    try {
      setLoading(true);

      const res = await fetch(
        `/api/admin/attendance?month=${selectedMonth}&year=${selectedYear}`,
        { cache: "no-store" }
      );

      if (!res.ok) {
        throw new Error("Gagal mengambil data presensi");
      }

      const json = await res.json();

      if (json.success) {
        const rawToday: any[] = Array.isArray(json.data?.todayLogs)
          ? json.data.todayLogs
          : [];
        const rawSummary: any[] = Array.isArray(json.data?.membersSummary)
          ? json.data.membersSummary
          : [];

        // Normalisasi todayLogs
        const normalizedToday: AttendanceRecord[] = rawToday.map((log) => ({
          id: String(log.id ?? ""),
          memberName: log.memberName || log.name || log.member?.name || "-",
          memberCode:
            log.memberCode || log.code || log.member?.memberCode || "-",
          date: log.date || "-",
          checkInTime: log.checkInTime || log.time || "-",
          status: log.status || "Hadir",
          notes: log.notes || "",
        }));

        // Hitung fallback dari todayLogs jika backend mengembalikan 0
        const todayCountByCode = new Map<string, number>();
        const todayCountByName = new Map<string, number>();

        normalizedToday.forEach((log) => {
          const codeKey = log.memberCode.toLowerCase().trim();
          const nameKey = log.memberName.toLowerCase().trim();
          if (codeKey && codeKey !== "-") {
            todayCountByCode.set(
              codeKey,
              (todayCountByCode.get(codeKey) || 0) + 1
            );
          }
          if (nameKey && nameKey !== "-") {
            todayCountByName.set(
              nameKey,
              (todayCountByName.get(nameKey) || 0) + 1
            );
          }
        });

        // Normalisasi membersSummary
        const normalizedSummary: MemberSummary[] = rawSummary.map((m) => {
          const code = String(m.memberCode || m.code || "-");
          const name = String(m.name || m.memberName || "-");
          const apiCount = extractTotalPresent(m);

          const fallbackCount =
            todayCountByCode.get(code.toLowerCase().trim()) ||
            todayCountByName.get(name.toLowerCase().trim()) ||
            0;

          return {
            id: String(m.id ?? ""),
            name,
            memberCode: code,
            phone: String(m.phone || m.noHp || "-"),
            totalPresent: Math.max(apiCount, fallbackCount),
            joinedDate: String(m.joinedDate || "-"),
            absentDays: Array.isArray(m.absentDays) ? m.absentDays : [],
          };
        });

        setTodayLogs(normalizedToday);
        setMembersSummary(normalizedSummary);
      } else {
        showToast(
          json.message || "Gagal memuat rekapitulasi presensi.",
          "error"
        );
      }
    } catch (error) {
      console.error(error);
      showToast("Kesalahan koneksi ke server.", "error");
    } finally {
      setLoading(false);
    }
  }, [selectedMonth, selectedYear, showToast]);

  useEffect(() => {
    fetchAttendanceData();
  }, [fetchAttendanceData]);

  // Filter pencarian
  const filteredMembers = useMemo(() => {
    const keyword = searchTerm.toLowerCase().trim();
    if (!keyword) return membersSummary;

    return membersSummary.filter(
      (member) =>
        member.name.toLowerCase().includes(keyword) ||
        member.memberCode.toLowerCase().includes(keyword) ||
        member.phone.toLowerCase().includes(keyword)
    );
  }, [membersSummary, searchTerm]);

  // Pagination
  const totalItems = filteredMembers.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const safeCurrentPage = Math.min(currentPage, Math.max(totalPages, 1));
  const startIndex = (safeCurrentPage - 1) * itemsPerPage;
  const endIndex = Math.min(startIndex + itemsPerPage, totalItems);
  const paginatedMembers = filteredMembers.slice(startIndex, endIndex);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedMonth, selectedYear, itemsPerPage]);

  // Statistik
  const totalRegisteredMembers = membersSummary.length;
  const totalSesiLatihanBulanIni = membersSummary.reduce(
    (acc, member) => acc + (Number(member.totalPresent) || 0),
    0
  );
  const targetIdealSesi = totalRegisteredMembers * 15 || 1;
  const progressPersentase = Math.min(
    Math.round((totalSesiLatihanBulanIni / targetIdealSesi) * 100),
    100
  );

  const selectedMonthLabel =
    monthsList.find((m) => m.value === selectedMonth)?.label || selectedMonth;

  const goToPage = (page: number) => {
    if (page >= 1 && page <= Math.max(totalPages, 1)) {
      setCurrentPage(page);
    }
  };

  return (
    <div className="space-y-6 w-full pb-10 text-slate-800 font-sans text-xs">
      {/* HERO HEADER */}
      <div className="bg-gradient-to-r from-blue-700 via-blue-800 to-indigo-800 rounded-3xl p-6 md:p-7 text-white shadow-md flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 bg-white/15 backdrop-blur-md px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider">
            <CalendarCheck size={12} />
            <span>Presensi & Kehadiran Gym 88</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight">
            Rekapitulasi Presensi Member
          </h1>
          <p className="text-blue-100 text-xs max-w-xl">
            Monitoring aktivitas latihan harian, total absensi bulanan, dan
            riwayat kehadiran member secara real-time.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 w-full lg:w-auto">
          <div className="flex items-center gap-1.5 bg-white/10 border border-white/20 rounded-2xl px-3 py-1.5">
            <CalendarDays size={14} className="text-blue-200" />
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="bg-transparent text-white font-bold text-xs outline-none cursor-pointer [&>option]:text-slate-900"
            >
              {monthsList.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            className="bg-white/10 border border-white/20 text-white rounded-2xl px-3 py-2 font-bold text-xs outline-none cursor-pointer [&>option]:text-slate-900"
          >
            {yearsList.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>

          <Link
            href="/admin/dashboard"
            className="bg-blue-600 hover:bg-blue-50 text-blue-900 font-bold px-3.5 py-2 rounded-2xl text-xs transition inline-flex items-center gap-1.5 shadow-sm"
          >
            <Home size={14} />
            <span>Dashboard</span>
          </Link>
        </div>
      </div>

      {/* RINGKASAN STATISTIK 4 KOLOM */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 p-4 sm:p-5 rounded-2xl shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-medium text-slate-400">
              Hadir Hari Ini
            </p>
            <p className="text-2xl font-black text-emerald-600 mt-0.5">
              {loading ? "-" : todayLogs.length}
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <CheckCircle2 size={20} />
          </div>
        </div>

        <div className="bg-white border border-slate-200 p-4 sm:p-5 rounded-2xl shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-medium text-slate-400">
              Total Member
            </p>
            <p className="text-2xl font-black text-slate-900 mt-0.5">
              {loading ? "-" : totalRegisteredMembers}
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <Users size={20} />
          </div>
        </div>

        <div className="bg-white border border-slate-200 p-4 sm:p-5 rounded-2xl shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-medium text-slate-400">
              Total Sesi ({selectedMonthLabel})
            </p>
            <p className="text-2xl font-black text-blue-600 mt-0.5">
              {loading ? "-" : totalSesiLatihanBulanIni}
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <Activity size={20} />
          </div>
        </div>

        <div className="bg-white border border-slate-200 p-4 sm:p-5 rounded-2xl shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-medium text-slate-400">
              Progress Target
            </p>
            <p className="text-2xl font-black text-amber-600 mt-0.5">
              {loading ? "-" : `${progressPersentase}%`}
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <TrendingUp size={20} />
          </div>
        </div>
      </div>

      {/* GRID UTAMA */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* PRESENSI HARI INI */}
          <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-xs">
            <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap justify-between items-center gap-3 bg-slate-50/50">
              <div>
                <h3 className="text-sm font-black text-slate-900">
                  Member yang Absen Hari Ini
                </h3>
                <p className="text-[11px] text-slate-500">
                  Daftar member yang berhasil check-in hari ini.
                </p>
              </div>

              <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-3 py-1 rounded-full font-bold text-[10px] inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                {todayLogs.length} Member Hadir
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-slate-500 border-b border-slate-100 uppercase text-[10px] font-black tracking-wider">
                    <th className="p-3.5 w-12">No</th>
                    <th className="p-3.5">Kode Member</th>
                    <th className="p-3.5">Nama Member</th>
                    <th className="p-3.5">Jam Check-In</th>
                    <th className="p-3.5">Status</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                  {loading ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="p-8 text-center text-slate-400"
                      >
                        <div className="inline-flex items-center gap-2">
                          <LoaderCircle
                            size={18}
                            className="animate-spin text-blue-600"
                          />
                          <span>Memuat data presensi hari ini...</span>
                        </div>
                      </td>
                    </tr>
                  ) : todayLogs.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="p-8 text-center text-slate-400"
                      >
                        Belum ada member yang melakukan absensi hari ini.
                      </td>
                    </tr>
                  ) : (
                    todayLogs.map((log, idx) => (
                      <tr
                        key={log.id || idx}
                        className="hover:bg-slate-50/80 transition"
                      >
                        <td className="p-3.5 font-mono text-slate-400">
                          {idx + 1}
                        </td>
                        <td className="p-3.5 font-mono font-bold text-blue-700">
                          {log.memberCode}
                        </td>
                        <td className="p-3.5 font-bold text-slate-900">
                          {log.memberName}
                        </td>
                        <td className="p-3.5 font-mono font-bold text-slate-700 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1">
                            <Clock size={11} className="text-slate-400" />
                            {log.checkInTime} WIB
                          </span>
                        </td>
                        <td className="p-3.5">
                          <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 rounded-full text-[10px] font-bold inline-flex items-center gap-1">
                            <CheckCircle2 size={10} />
                            {log.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* TOTAL ABSENSI BULANAN */}
          <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-xs">
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50">
              <h3 className="text-sm font-black text-slate-900">
                Total Absensi Bulanan Member
              </h3>
              <p className="text-[11px] text-slate-500">
                Rekap untuk periode:{" "}
                <strong className="text-blue-600">
                  {selectedMonthLabel} {selectedYear}
                </strong>
              </p>
            </div>

            <div className="p-5 sm:p-6 space-y-4">
              {/* SEARCH DAN JUMLAH DATA */}
              <div className="flex flex-col sm:flex-row justify-between gap-3">
                <div className="relative flex-1">
                  <Search
                    size={15}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Cari nama, kode member, atau nomor HP..."
                    className="w-full pl-10 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:border-blue-600 focus:bg-white focus:ring-2 focus:ring-blue-100 transition text-xs text-slate-700"
                  />

                  {searchTerm && (
                    <button
                      type="button"
                      onClick={() => setSearchTerm("")}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-rose-500 cursor-pointer"
                      title="Hapus pencarian"
                    >
                      <X size={15} />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-slate-500 whitespace-nowrap">
                    Tampilkan
                  </span>

                  <select
                    value={itemsPerPage}
                    onChange={(e) => setItemsPerPage(Number(e.target.value))}
                    className="border border-slate-200 rounded-xl px-3 py-2 bg-white font-bold text-slate-700 outline-none focus:border-blue-600 cursor-pointer"
                  >
                    <option value={5}>5</option>
                    <option value={10}>10</option>
                    <option value={20}>20</option>
                    <option value={50}>50</option>
                  </select>
                </div>
              </div>

              {/* TABEL */}
              <div className="overflow-x-auto border border-slate-200/80 rounded-2xl">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-slate-500 border-b border-slate-200/80 uppercase text-[10px] font-black tracking-wider">
                      <th className="p-3.5 w-12">No</th>
                      <th className="p-3.5">Kode</th>
                      <th className="p-3.5">Nama Member</th>
                      <th className="p-3.5">No. HP</th>
                      <th className="p-3.5 text-center">Total Hadir</th>
                      <th className="p-3.5 text-center">Aksi</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                    {loading ? (
                      <tr>
                        <td
                          colSpan={6}
                          className="p-8 text-center text-slate-400"
                        >
                          <div className="inline-flex items-center gap-2">
                            <LoaderCircle
                              size={18}
                              className="animate-spin text-blue-600"
                            />
                            <span>Memuat rekapitulasi...</span>
                          </div>
                        </td>
                      </tr>
                    ) : paginatedMembers.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="p-10 text-center">
                          <FolderOpen
                            size={28}
                            className="text-slate-300 mx-auto mb-2"
                          />
                          <p className="font-bold text-slate-600">
                            {searchTerm
                              ? "Member tidak ditemukan."
                              : "Belum ada data member."}
                          </p>
                          <p className="text-[10px] text-slate-400 mt-1">
                            {searchTerm
                              ? "Coba gunakan nama, kode member, atau nomor HP lainnya."
                              : "Data member akan ditampilkan di sini."}
                          </p>
                        </td>
                      </tr>
                    ) : (
                      paginatedMembers.map((m, idx) => (
                        <tr
                          key={m.id}
                          className="hover:bg-blue-50/50 transition"
                        >
                          <td className="p-3.5 font-mono text-slate-400">
                            {startIndex + idx + 1}
                          </td>

                          <td className="p-3.5 font-mono font-bold text-blue-700">
                            {m.memberCode}
                          </td>

                          <td className="p-3.5 font-bold text-slate-900">
                            {m.name}
                          </td>

                          <td className="p-3.5 text-slate-600">{m.phone}</td>

                          <td className="p-3.5 text-center">
                            <span
                              className={`font-black px-3 py-1 rounded-full text-[11px] inline-block ${
                                m.totalPresent > 0
                                  ? "bg-blue-100 text-blue-800"
                                  : "bg-slate-100 text-slate-500"
                              }`}
                            >
                              {m.totalPresent} Hari
                            </span>
                          </td>

                          <td className="p-3.5 text-center">
                            <Link
                              href={`/admin/attendance/${m.id}?month=${selectedMonth}&year=${selectedYear}`}
                              className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-3.5 py-1.5 rounded-xl text-[10px] transition inline-flex items-center gap-1.5 shadow-xs"
                            >
                              <Eye size={12} />
                              <span>Detail</span>
                            </Link>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* FOOTER PAGINATION */}
              <div className="flex flex-col sm:flex-row justify-between items-center gap-4 pt-1">
                <p className="text-[11px] text-slate-500">
                  Menampilkan{" "}
                  <strong className="text-slate-800">
                    {totalItems === 0 ? 0 : startIndex + 1}
                  </strong>
                  {" - "}
                  <strong className="text-slate-800">{endIndex}</strong>
                  {" dari "}
                  <strong className="text-blue-600">{totalItems}</strong>
                  {" member"}
                </p>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => goToPage(1)}
                    disabled={safeCurrentPage === 1 || totalPages === 0}
                    className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-blue-50 hover:text-blue-600 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                    title="Halaman pertama"
                  >
                    <ChevronsLeft size={14} />
                  </button>

                  <button
                    type="button"
                    onClick={() => goToPage(safeCurrentPage - 1)}
                    disabled={safeCurrentPage === 1 || totalPages === 0}
                    className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-blue-50 hover:text-blue-600 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                    title="Sebelumnya"
                  >
                    <ChevronLeft size={14} />
                  </button>

                  {Array.from({ length: totalPages }, (_, i) => i + 1)
                    .filter(
                      (page) =>
                        page === 1 ||
                        page === totalPages ||
                        Math.abs(page - safeCurrentPage) <= 1
                    )
                    .map((page, index, array) => (
                      <span key={page} className="contents">
                        {index > 0 && page - array[index - 1] > 1 && (
                          <span className="px-1 text-slate-400">...</span>
                        )}

                        <button
                          type="button"
                          onClick={() => goToPage(page)}
                          className={`w-8 h-8 rounded-lg border font-bold transition cursor-pointer ${
                            safeCurrentPage === page
                              ? "bg-blue-600 border-blue-600 text-white shadow-sm"
                              : "border-slate-200 text-slate-600 hover:bg-blue-50 hover:text-blue-600"
                          }`}
                        >
                          {page}
                        </button>
                      </span>
                    ))}

                  <button
                    type="button"
                    onClick={() => goToPage(safeCurrentPage + 1)}
                    disabled={
                      safeCurrentPage === totalPages || totalPages === 0
                    }
                    className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-blue-50 hover:text-blue-600 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                    title="Berikutnya"
                  >
                    <ChevronRight size={14} />
                  </button>

                  <button
                    type="button"
                    onClick={() => goToPage(totalPages)}
                    disabled={
                      safeCurrentPage === totalPages || totalPages === 0
                    }
                    className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-blue-50 hover:text-blue-600 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                    title="Halaman terakhir"
                  >
                    <ChevronsRight size={14} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* KOLOM KANAN: STATISTIK */}
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs space-y-4">
            <h3 className="text-sm font-black text-slate-900 border-b border-slate-100 pb-3 flex items-center justify-between">
              <span>Progress Kehadiran Bulanan</span>
              <TrendingUp size={16} className="text-blue-600" />
            </h3>

            <div className="space-y-4">
              <div className="bg-blue-50/70 border border-blue-200 p-4 rounded-2xl space-y-2.5">
                <div className="flex justify-between items-center text-slate-700 font-bold">
                  <span>Target Aktivitas Gym</span>
                  <span className="text-blue-700 font-black">
                    {progressPersentase}%
                  </span>
                </div>

                <div className="w-full bg-slate-200 rounded-full h-2.5 overflow-hidden">
                  <div
                    className="bg-blue-600 h-2.5 rounded-full transition-all duration-500"
                    style={{ width: `${progressPersentase}%` }}
                  />
                </div>

                <p className="text-[10px] text-slate-500 pt-1 leading-relaxed">
                  Akumulasi total sesi latihan seluruh member pada periode{" "}
                  <strong className="text-slate-800">
                    {selectedMonthLabel} {selectedYear}
                  </strong>
                  .
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="bg-slate-50 border border-slate-200 p-3.5 rounded-2xl text-center space-y-0.5">
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">
                    Total Member
                  </span>
                  <span className="text-base font-black text-slate-900">
                    {totalRegisteredMembers}
                  </span>
                  <span className="text-[10px] text-slate-400 block">Orang</span>
                </div>

                <div className="bg-slate-50 border border-slate-200 p-3.5 rounded-2xl text-center space-y-0.5">
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">
                    Total Sesi
                  </span>
                  <span className="text-base font-black text-blue-600">
                    {totalSesiLatihanBulanIni}
                  </span>
                  <span className="text-[10px] text-slate-400 block">Sesi</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}