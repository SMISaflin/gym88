"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Plus,
  List,
  Receipt,
  Trash2,
  LoaderCircle,
  AlertTriangle,
  Search,
  CheckCircle2,
  Clock,
  XCircle,
  ArrowLeftRight,
  CreditCard,
  Save,
  X,
  Home,
} from "lucide-react";
import { useToast } from "@/components/ToastProvider";

interface Transaction {
  id: string;
  invoiceNumber: string;
  memberName: string;
  packageTitle: string;
  amount: string;
  paymentMethod: string;
  paymentStatus: string;
  paidAt: string;
  createdAt: string;
}

export default function AdminTransactionsPage() {
  const { showToast } = useToast();

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<"daftar" | "tambah">("daftar");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Filter & Pencarian
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  // Modal Hapus Kustom
  const [deleteTarget, setDeleteTarget] = useState<Transaction | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Data master untuk form pilihan
  const [members, setMembers] = useState<any[]>([]);
  const [packages, setPackages] = useState<any[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    memberProfileId: "",
    packageId: "",
    paymentMethod: "QRIS",
    paymentStatus: "SUCCESS",
  });

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/admin/transactions", { cache: "no-store" });
      const json = await res.json();
      if (json.success) {
        const list = Array.isArray(json.data) ? json.data : [];
        setTransactions(list);
        if (
          list.length > 0 &&
          (!selectedId || !list.some((t: Transaction) => t.id === selectedId))
        ) {
          setSelectedId(list[0].id);
        }
      } else {
        showToast("Gagal memuat data transaksi.", "error");
      }
    } catch (error) {
      showToast("Kesalahan koneksi database.", "error");
    } finally {
      setLoading(false);
    }
  }, [showToast, selectedId]);

  // Ambil daftar member dan paket untuk dropdown form
  const fetchMasterData = useCallback(async () => {
    try {
      const [resMembers, resPackages] = await Promise.all([
        fetch("/api/admin/members", { cache: "no-store" }),
        fetch("/api/admin/packages", { cache: "no-store" }),
      ]);
      const jsonM = await resMembers.json();
      const jsonP = await resPackages.json();

      if (jsonM.success) setMembers(Array.isArray(jsonM.data) ? jsonM.data : []);
      if (jsonP.success) setPackages(Array.isArray(jsonP.data) ? jsonP.data : []);
    } catch (error) {
      console.error("Gagal memuat master data:", error);
    }
  }, []);

  useEffect(() => {
    fetchData();
    fetchMasterData();
  }, []);

  const handleOpenTambah = () => {
    setFormData({
      memberProfileId: members.length > 0 ? members[0].id : "",
      packageId: packages.length > 0 ? packages[0].id : "",
      paymentMethod: "QRIS",
      paymentStatus: "SUCCESS",
    });
    setMode("tambah");
  };

  const confirmDelete = async () => {
    if (!deleteTarget || isDeleting) return;

    try {
      setIsDeleting(true);
      const res = await fetch(
        `/api/admin/transactions?id=${deleteTarget.id}`,
        { method: "DELETE" }
      );
      const json = await res.json();
      if (json.success) {
        showToast("Transaksi berhasil dihapus!", "success");
        setSelectedId(null);
        fetchData();
      } else {
        showToast(`Gagal: ${json.message}`, "error");
      }
    } catch (error) {
      showToast("Terjadi kesalahan sistem.", "error");
    } finally {
      setIsDeleting(false);
      setDeleteTarget(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.memberProfileId || !formData.packageId) {
      showToast("Pilih member dan paket membership terlebih dahulu!", "warning");
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await fetch("/api/admin/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const json = await res.json();
      if (json.success) {
        showToast("Transaksi pembayaran berhasil dicatat!", "success");
        fetchData();
        setMode("daftar");
      } else {
        showToast(`Gagal: ${json.message}`, "error");
      }
    } catch (error) {
      showToast("Kesalahan koneksi ke server.", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Hitung statistik
  const totalSuccess = transactions.filter(
    (t) => t.paymentStatus === "SUCCESS"
  ).length;
  const totalPending = transactions.filter(
    (t) => t.paymentStatus === "PENDING"
  ).length;
  const totalFailed = transactions.filter(
    (t) => t.paymentStatus === "FAILED"
  ).length;

  // Filter data tabel
  const filteredTransactions = transactions.filter((tx) => {
    const q = searchQuery.toLowerCase();
    const matchSearch =
      tx.invoiceNumber?.toLowerCase().includes(q) ||
      tx.memberName?.toLowerCase().includes(q) ||
      tx.packageTitle?.toLowerCase().includes(q) ||
      tx.paymentMethod?.toLowerCase().includes(q);
    const matchStatus =
      statusFilter === "ALL" || tx.paymentStatus === statusFilter;
    return matchSearch && matchStatus;
  });

  const selectedTx = transactions.find((t) => t.id === selectedId) || null;

  return (
    <div className="space-y-6 w-full pb-10 text-slate-800 font-sans text-xs relative">
      {/* MODAL KONFIRMASI HAPUS */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 max-w-sm w-full space-y-5 shadow-2xl">
            <div className="w-12 h-12 bg-rose-50 text-rose-600 border border-rose-200 rounded-2xl flex items-center justify-center mx-auto">
              <AlertTriangle size={22} />
            </div>

            <div className="text-center space-y-1.5">
              <h3 className="text-base font-black text-slate-900">
                Hapus Transaksi Ini?
              </h3>
              <p className="text-slate-500 text-xs leading-relaxed">
                Invoice{" "}
                <span className="font-mono font-bold text-slate-800">
                  {deleteTarget.invoiceNumber}
                </span>{" "}
                atas nama{" "}
                <span className="font-bold text-slate-800">
                  {deleteTarget.memberName}
                </span>{" "}
                akan dihapus secara permanen dari database.
              </p>
            </div>

            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setDeleteTarget(null)}
                className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2.5 rounded-xl transition cursor-pointer disabled:opacity-60"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={confirmDelete}
                className="flex-1 bg-rose-600 hover:bg-rose-700 text-white font-bold py-2.5 rounded-xl shadow-sm transition cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-60"
              >
                {isDeleting ? (
                  <>
                    <LoaderCircle size={14} className="animate-spin" />
                    <span>Menghapus...</span>
                  </>
                ) : (
                  <>
                    <Trash2 size={14} />
                    <span>Ya, Hapus</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* HERO HEADER */}
      <div className="bg-gradient-to-r from-blue-700 via-blue-800 to-indigo-800 rounded-3xl p-6 md:p-7 text-white shadow-md flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 bg-white/15 backdrop-blur-md px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider">
            <ArrowLeftRight size={12} />
            <span>Manajemen Keuangan Gym 88</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight">
            Transaksi & Pembayaran
          </h1>
          <p className="text-blue-100 text-xs max-w-xl">
            Kelola riwayat pembayaran paket membership, pencatatan manual kasir,
            metode pembayaran, dan status lunas secara real-time.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link
            href="/admin/dashboard"
            className="bg-white/10 hover:bg-white/20 text-white border border-white/20 font-bold px-3.5 py-2.5 rounded-2xl text-xs transition inline-flex items-center gap-1.5"
          >
            <Home size={14} />
            <span>Dashboard</span>
          </Link>
          <button
            type="button"
            onClick={() => setMode("daftar")}
            className={`font-bold px-4 py-2.5 rounded-2xl text-xs transition inline-flex items-center gap-1.5 cursor-pointer ${
              mode === "daftar"
                ? "bg-white text-blue-900 shadow-sm"
                : "bg-white/10 hover:bg-white/20 text-white border border-white/20"
            }`}
          >
            <List size={14} />
            <span>Daftar</span>
          </button>
          <button
            type="button"
            onClick={handleOpenTambah}
            className={`font-bold px-4 py-2.5 rounded-2xl text-xs transition inline-flex items-center gap-1.5 cursor-pointer ${
              mode === "tambah"
                ? "bg-white text-blue-900 shadow-sm"
                : "bg-emerald-500 hover:bg-emerald-600 text-white shadow-sm"
            }`}
          >
            <Plus size={14} />
            <span>Catat Transaksi</span>
          </button>
        </div>
      </div>

      {/* RINGKASAN STATISTIK */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 p-4 sm:p-5 rounded-2xl shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-medium text-slate-400">
              Total Transaksi
            </p>
            <p className="text-2xl font-black text-slate-900 mt-0.5">
              {loading ? "-" : transactions.length}
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <Receipt size={20} />
          </div>
        </div>

        <div className="bg-white border border-slate-200 p-4 sm:p-5 rounded-2xl shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-medium text-slate-400">
              Sukses / Lunas
            </p>
            <p className="text-2xl font-black text-emerald-600 mt-0.5">
              {loading ? "-" : totalSuccess}
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <CheckCircle2 size={20} />
          </div>
        </div>

        <div className="bg-white border border-slate-200 p-4 sm:p-5 rounded-2xl shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-medium text-slate-400">
              Menunggu (Pending)
            </p>
            <p className="text-2xl font-black text-amber-600 mt-0.5">
              {loading ? "-" : totalPending}
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Clock size={20} />
          </div>
        </div>

        <div className="bg-white border border-slate-200 p-4 sm:p-5 rounded-2xl shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-medium text-slate-400">
              Gagal (Failed)
            </p>
            <p className="text-2xl font-black text-rose-600 mt-0.5">
              {loading ? "-" : totalFailed}
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
            <XCircle size={20} />
          </div>
        </div>
      </div>

      {/* MAIN CONTAINER CARD */}
      <div className="bg-white border border-slate-200 rounded-3xl shadow-xs overflow-hidden">
        {/* Info Strip */}
        <div className="bg-blue-50/70 border-b border-blue-100 text-blue-900 px-5 py-3 flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
            {mode === "daftar" ? <Receipt size={15} /> : <CreditCard size={15} />}
          </div>
          <span className="text-[11px] sm:text-xs font-medium">
            {mode === "daftar"
              ? "Seluruh transaksi pembayaran paket membership tercatat secara real-time dari database MySQL."
              : "Formulir pencatatan transaksi manual kasir atau validasi pembayaran QRIS / Transfer Bank."}
          </span>
        </div>

        {/* MODE DAFTAR */}
        {mode === "daftar" && (
          <div className="p-5 sm:p-6 space-y-5">
            {/* Search & Filter Bar */}
            <div className="flex flex-col md:flex-row justify-between items-stretch md:items-center gap-3">
              <div className="relative w-full md:w-80">
                <Search
                  size={15}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari invoice, member, paket..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl pl-10 pr-4 py-2.5 text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-600 focus:bg-white transition"
                />
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
                {[
                  { key: "ALL", label: "Semua" },
                  { key: "SUCCESS", label: "Success" },
                  { key: "PENDING", label: "Pending" },
                  { key: "FAILED", label: "Failed" },
                ].map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setStatusFilter(item.key)}
                    className={`px-3.5 py-2 rounded-xl font-bold transition whitespace-nowrap cursor-pointer ${
                      statusFilter === item.key
                        ? "bg-blue-600 text-white shadow-xs"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Tabel Transaksi */}
            <div className="overflow-x-auto border border-slate-200/80 rounded-2xl">
              <table className="w-full text-left border-collapse min-w-[780px]">
                <thead>
                  <tr className="bg-slate-50 text-slate-500 border-b border-slate-200/80 uppercase tracking-wider text-[10px] font-black">
                    <th className="p-3.5 text-center w-14">Pilih</th>
                    <th className="p-3.5 w-12">No</th>
                    <th className="p-3.5">No. Invoice</th>
                    <th className="p-3.5">Nama Member</th>
                    <th className="p-3.5">Paket Gym</th>
                    <th className="p-3.5">Nominal</th>
                    <th className="p-3.5">Metode</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5">Tanggal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                  {loading ? (
                    <tr>
                      <td colSpan={9} className="p-10 text-center text-slate-400">
                        <div className="inline-flex flex-col items-center gap-2">
                          <LoaderCircle
                            size={22}
                            className="animate-spin text-blue-600"
                          />
                          <span>Memuat data transaksi dari database...</span>
                        </div>
                      </td>
                    </tr>
                  ) : filteredTransactions.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="p-10 text-center text-slate-400">
                        <div className="inline-flex flex-col items-center gap-1.5">
                          <Receipt size={26} className="text-slate-300" />
                          <span>
                            {transactions.length === 0
                              ? "Belum ada riwayat transaksi pembayaran di database."
                              : "Tidak ada transaksi yang cocok dengan pencarian/filter."}
                          </span>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredTransactions.map((tx, idx) => {
                      const isSelected = selectedId === tx.id;
                      const isSuccess = tx.paymentStatus === "SUCCESS";
                      const isPending = tx.paymentStatus === "PENDING";

                      return (
                        <tr
                          key={tx.id}
                          onClick={() => setSelectedId(tx.id)}
                          className={`cursor-pointer transition-colors ${
                            isSelected
                              ? "bg-blue-50/70"
                              : "hover:bg-slate-50/80"
                          }`}
                        >
                          <td className="p-3.5 text-center">
                            <input
                              type="radio"
                              name="selectedTx"
                              checked={isSelected}
                              onChange={() => setSelectedId(tx.id)}
                              className="accent-blue-600 w-4 h-4 cursor-pointer"
                            />
                          </td>
                          <td className="p-3.5 text-slate-400 font-mono">
                            {idx + 1}
                          </td>
                          <td className="p-3.5 font-bold font-mono text-blue-700">
                            {tx.invoiceNumber}
                          </td>
                          <td className="p-3.5 font-bold text-slate-900">
                            {tx.memberName}
                          </td>
                          <td className="p-3.5 text-slate-700">
                            {tx.packageTitle}
                          </td>
                          <td className="p-3.5 font-mono font-bold text-slate-900">
                            {tx.amount}
                          </td>
                          <td className="p-3.5">
                            <span className="inline-flex items-center gap-1 bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg text-[10px] font-bold">
                              <CreditCard size={11} className="text-slate-500" />
                              {tx.paymentMethod}
                            </span>
                          </td>
                          <td className="p-3.5">
                            <span
                              className={`px-2.5 py-1 rounded-full text-[10px] font-bold inline-flex items-center gap-1 ${
                                isSuccess
                                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200/70"
                                  : isPending
                                  ? "bg-amber-50 text-amber-700 border border-amber-200/70"
                                  : "bg-rose-50 text-rose-700 border border-rose-200/70"
                              }`}
                            >
                              {isSuccess ? (
                                <CheckCircle2 size={11} />
                              ) : isPending ? (
                                <Clock size={11} />
                              ) : (
                                <XCircle size={11} />
                              )}
                              <span>{tx.paymentStatus}</span>
                            </span>
                          </td>
                          <td className="p-3.5 text-slate-500 whitespace-nowrap">
                            {tx.createdAt}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Footer Tabel */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pt-1">
              <span className="text-slate-500 text-[11px]">
                Menampilkan{" "}
                <strong className="text-slate-800">
                  {filteredTransactions.length}
                </strong>{" "}
                dari{" "}
                <strong className="text-slate-800">
                  {transactions.length}
                </strong>{" "}
                transaksi
              </span>

              <button
                type="button"
                disabled={!selectedTx}
                onClick={() => selectedTx && setDeleteTarget(selectedTx)}
                className="bg-rose-500 hover:bg-rose-600 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed text-white font-bold px-4 py-2.5 rounded-xl text-xs shadow-xs transition inline-flex items-center gap-2 cursor-pointer"
              >
                <Trash2 size={14} />
                <span>Hapus Transaksi Terpilih</span>
              </button>
            </div>
          </div>
        )}

        {/* MODE TAMBAH (FORMULIR) */}
        {mode === "tambah" && (
          <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
              {/* Pilih Member */}
              <div className="space-y-1.5">
                <label className="font-bold text-slate-700 block">
                  Pilih Anggota (Member){" "}
                  <span className="text-rose-500">*</span>
                </label>
                <select
                  required
                  value={formData.memberProfileId}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      memberProfileId: e.target.value,
                    })
                  }
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 focus:bg-white transition"
                >
                  <option value="">-- Pilih Member --</option>
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.nim})
                    </option>
                  ))}
                </select>
              </div>

              {/* Pilih Paket */}
              <div className="space-y-1.5">
                <label className="font-bold text-slate-700 block">
                  Pilih Paket Membership{" "}
                  <span className="text-rose-500">*</span>
                </label>
                <select
                  required
                  value={formData.packageId}
                  onChange={(e) =>
                    setFormData({ ...formData, packageId: e.target.value })
                  }
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 focus:bg-white transition"
                >
                  <option value="">-- Pilih Paket --</option>
                  {packages.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title} ({p.price})
                    </option>
                  ))}
                </select>
              </div>

              {/* Metode Pembayaran */}
              <div className="space-y-1.5">
                <label className="font-bold text-slate-700 block">
                  Metode Pembayaran
                </label>
                <select
                  value={formData.paymentMethod}
                  onChange={(e) =>
                    setFormData({ ...formData, paymentMethod: e.target.value })
                  }
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 focus:bg-white transition"
                >
                  <option value="QRIS">QRIS</option>
                  <option value="TRANSFER">Transfer Bank</option>
                  <option value="CASHIER">Kasir Tunai</option>
                </select>
              </div>

              {/* Status Pembayaran */}
              <div className="space-y-1.5">
                <label className="font-bold text-slate-700 block">
                  Status Pembayaran
                </label>
                <select
                  value={formData.paymentStatus}
                  onChange={(e) =>
                    setFormData({ ...formData, paymentStatus: e.target.value })
                  }
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 focus:bg-white transition"
                >
                  <option value="SUCCESS">SUCCESS (Lunas / Aktifkan)</option>
                  <option value="PENDING">PENDING (Menunggu)</option>
                  <option value="FAILED">FAILED (Gagal)</option>
                </select>
              </div>
            </div>

            {/* Tombol Simpan Form */}
            <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setMode("daftar")}
                className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold px-5 py-2.5 rounded-xl transition inline-flex items-center gap-1.5 cursor-pointer"
              >
                <X size={14} />
                <span>Batal</span>
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-bold px-6 py-2.5 rounded-xl shadow-xs transition inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
              >
                {isSubmitting ? (
                  <>
                    <LoaderCircle size={14} className="animate-spin" />
                    <span>Menyimpan...</span>
                  </>
                ) : (
                  <>
                    <Save size={14} />
                    <span>Simpan & Catat Transaksi</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}