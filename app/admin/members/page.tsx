"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import {
  Users,
  Home,
  Plus,
  Pencil,
  Trash2,
  List,
  Search,
  X,
  CheckCircle2,
  AlertCircle,
  XCircle,
  LoaderCircle,
  AlertTriangle,
  Save,
  FolderOpen,
  Phone,
  IdCard,
  Package,
} from "lucide-react";
import { useToast } from "@/components/ToastProvider";

interface Member {
  id: string;
  name: string;
  nim: string;
  phone: string;
  gender: string;
  status: string;
  package: string;
  packageId?: string;
}

interface PackageOption {
  id: string;
  title: string;
  price: string | number;
}

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .map((n) => n[0])
    .join("")
    .substring(0, 2)
    .toUpperCase();
}

export default function GymMemberManagePage() {
  const { showToast } = useToast();

  // Daftar data member dari Database MySQL
  const [members, setMembers] = useState<Member[]>([]);
  const [packages, setPackages] = useState<PackageOption[]>([]);
  const [loading, setLoading] = useState(true);

  // Mode halaman: 'daftar' (tabel), 'tambah', 'ubah'
  const [mode, setMode] = useState<"daftar" | "tambah" | "ubah">("daftar");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Pencarian & filter status
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "ALL" | "Aktif" | "Kurang Aktif" | "Tidak Aktif"
  >("ALL");

  // Modal hapus & loading state
  const [deleteTarget, setDeleteTarget] = useState<Member | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    name: "",
    nim: "",
    phone: "",
    gender: "Laki-laki",
    status: "Aktif",
    packageId: "",
  });

  const fetchMembers = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/admin/members", { cache: "no-store" });
      const json = await res.json();

      if (json.success && Array.isArray(json.data)) {
        setMembers(json.data);
        if (json.data.length > 0) {
          setSelectedId((prev) =>
            prev && json.data.some((m: Member) => m.id === prev)
              ? prev
              : json.data[0].id
          );
        } else {
          setSelectedId(null);
        }
      } else {
        setMembers([]);
        setSelectedId(null);
      }
    } catch (error) {
      console.error("Gagal memuat data member:", error);
      showToast("Terjadi kesalahan koneksi database.", "error");
      setMembers([]);
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  const fetchPackages = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/packages", { cache: "no-store" });
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        setPackages(json.data);
      } else {
        setPackages([]);
      }
    } catch (error) {
      console.error("Gagal memuat paket:", error);
      setPackages([]);
    }
  }, []);

  useEffect(() => {
    fetchMembers();
    fetchPackages();
  }, [fetchMembers, fetchPackages]);

  const filteredMembers = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return members.filter((m) => {
      const matchSearch =
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.nim.toLowerCase().includes(q) ||
        (m.phone || "").toLowerCase().includes(q) ||
        (m.package || "").toLowerCase().includes(q);
      const matchStatus = statusFilter === "ALL" || m.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [members, searchQuery, statusFilter]);

  const stats = useMemo(() => {
    const active = members.filter((m) => m.status === "Aktif").length;
    const lessActive = members.filter((m) => m.status === "Kurang Aktif").length;
    const inactive = members.filter(
      (m) => m.status !== "Aktif" && m.status !== "Kurang Aktif"
    ).length;
    return { total: members.length, active, lessActive, inactive };
  }, [members]);

  const selectedMember =
    members.find((m) => m.id === selectedId) || null;

  const handleOpenTambah = () => {
    setFormData({
      name: "",
      nim: "",
      phone: "",
      gender: "Laki-laki",
      status: "Aktif",
      packageId: packages.length > 0 ? packages[0].id : "",
    });
    setMode("tambah");
  };

  const handleOpenUbah = (target?: Member) => {
    const current = target || selectedMember;
    if (current) {
      setSelectedId(current.id);
      setFormData({
        name: current.name,
        nim: current.nim,
        phone: current.phone || "",
        gender: current.gender || "Laki-laki",
        status: current.status || "Aktif",
        packageId:
          current.packageId || (packages.length > 0 ? packages[0].id : ""),
      });
      setMode("ubah");
    } else {
      showToast(
        "Pilih data member terlebih dahulu pada menu Daftar!",
        "warning"
      );
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget || isDeleting) return;

    try {
      setIsDeleting(true);
      const res = await fetch(`/api/admin/members?id=${deleteTarget.id}`, {
        method: "DELETE",
      });
      const json = await res.json();

      if (json.success) {
        showToast("Member berhasil dihapus dari database!", "success");
        await fetchMembers();
        if (selectedId === deleteTarget.id) setSelectedId(null);
        setMode("daftar");
      } else {
        showToast(`Gagal menghapus: ${json.message}`, "error");
      }
    } catch {
      showToast("Terjadi kesalahan sistem saat menghapus data.", "error");
    } finally {
      setIsDeleting(false);
      setDeleteTarget(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.nim.trim()) {
      showToast("Nama dan NIM/ID wajib diisi!", "warning");
      return;
    }

    try {
      setIsSubmitting(true);
      const method = mode === "tambah" ? "POST" : "PUT";
      const payload =
        mode === "ubah" ? { ...formData, id: selectedId } : formData;

      const res = await fetch("/api/admin/members", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = await res.json();

      if (json.success) {
        showToast(
          mode === "tambah"
            ? "Member baru berhasil disimpan ke database!"
            : "Data member berhasil diperbarui!",
          "success"
        );
        await fetchMembers();
        setMode("daftar");
      } else {
        showToast(`Gagal: ${json.message}`, "error");
      }
    } catch {
      showToast("Terjadi kesalahan koneksi ke server.", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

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
                Hapus Data Member?
              </h3>
              <p className="text-slate-500 text-xs leading-relaxed">
                Member{" "}
                <span className="font-bold text-slate-800">
                  {deleteTarget.name}
                </span>{" "}
                ({deleteTarget.nim}) akan dihapus permanen dari database.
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
            <Users size={12} />
            <span>Membership Gym 88</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight">
            Pengelolaan Data Anggota (Member)
          </h1>
          <p className="text-blue-100 text-xs max-w-xl">
            Kelola data anggota, paket membership, kontak, dan status
            keaktifan langsung dari database MySQL.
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

          {/* Aktifkan tombol di bawah jika ingin menambah member manual dari halaman ini */}
          {false && (
            <button
              type="button"
              onClick={handleOpenTambah}
              className="bg-emerald-500 hover:bg-emerald-600 text-white font-bold px-4 py-2.5 rounded-2xl text-xs transition inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
            >
              <Plus size={14} />
              <span>Tambah</span>
            </button>
          )}
        </div>
      </div>

      {/* STATISTIK 4 KOLOM */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 p-4 sm:p-5 rounded-2xl shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-medium text-slate-400">
              Total Member
            </p>
            <p className="text-2xl font-black text-slate-900 mt-0.5">
              {loading ? "-" : stats.total}
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <Users size={20} />
          </div>
        </div>

        <div className="bg-white border border-slate-200 p-4 sm:p-5 rounded-2xl shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-medium text-slate-400">Aktif</p>
            <p className="text-2xl font-black text-emerald-600 mt-0.5">
              {loading ? "-" : stats.active}
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <CheckCircle2 size={20} />
          </div>
        </div>

        <div className="bg-white border border-slate-200 p-4 sm:p-5 rounded-2xl shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-medium text-slate-400">
              Kurang Aktif
            </p>
            <p className="text-2xl font-black text-amber-600 mt-0.5">
              {loading ? "-" : stats.lessActive}
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <AlertCircle size={20} />
          </div>
        </div>

        <div className="bg-white border border-slate-200 p-4 sm:p-5 rounded-2xl shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-medium text-slate-400">
              Tidak Aktif
            </p>
            <p className="text-2xl font-black text-rose-600 mt-0.5">
              {loading ? "-" : stats.inactive}
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
            <XCircle size={20} />
          </div>
        </div>
      </div>

      {/* MAIN CONTAINER CARD */}
      <div className="bg-white border border-slate-200 rounded-3xl shadow-xs overflow-hidden">
        {/* Info Banner */}
        <div className="bg-blue-50/70 border-b border-blue-100 text-blue-900 px-5 py-3 flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
            <Users size={15} />
          </div>
          <span className="text-[11px] sm:text-xs font-medium">
            {mode === "daftar" &&
              "Menampilkan seluruh daftar rekapitulasi anggota Gym 88 dari database MySQL. Pilih baris untuk mengedit atau menghapus data."}
            {mode === "tambah" &&
              "Formulir penambahan data anggota baru Gym 88 ke dalam sistem database."}
            {mode === "ubah" &&
              "Formulir pembaruan informasi profil, paket, dan status keaktifan anggota di database."}
          </span>
        </div>

        {/* MODE DAFTAR */}
        {mode === "daftar" && (
          <div className="p-5 sm:p-6 space-y-5">
            {/* Search & Filter */}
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
                  placeholder="Cari nama, NIM/ID, HP, atau paket..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl pl-10 pr-9 py-2.5 text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-600 focus:bg-white transition"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-rose-500 cursor-pointer"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
                {[
                  { key: "ALL" as const, label: "Semua" },
                  { key: "Aktif" as const, label: "Aktif" },
                  { key: "Kurang Aktif" as const, label: "Kurang Aktif" },
                  { key: "Tidak Aktif" as const, label: "Tidak Aktif" },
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

            {/* Tabel Member */}
            <div className="overflow-x-auto border border-slate-200/80 rounded-2xl">
              <table className="w-full text-left border-collapse min-w-[780px]">
                <thead>
                  <tr className="bg-slate-50 text-slate-500 border-b border-slate-200/80 uppercase tracking-wider text-[10px] font-black">
                    <th className="p-3.5 text-center w-14">Pilih</th>
                    <th className="p-3.5 w-12">No</th>
                    <th className="p-3.5">Nama Member</th>
                    <th className="p-3.5">NIM / ID</th>
                    <th className="p-3.5">No. HP</th>
                    <th className="p-3.5">Gender</th>
                    <th className="p-3.5">Paket</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5 text-center w-24">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                  {loading ? (
                    <tr>
                      <td
                        colSpan={9}
                        className="p-10 text-center text-slate-400"
                      >
                        <div className="inline-flex flex-col items-center gap-2">
                          <LoaderCircle
                            size={22}
                            className="animate-spin text-blue-600"
                          />
                          <span>Memuat data dari database...</span>
                        </div>
                      </td>
                    </tr>
                  ) : !Array.isArray(filteredMembers) ||
                    filteredMembers.length === 0 ? (
                    <tr>
                      <td
                        colSpan={9}
                        className="p-10 text-center text-slate-400"
                      >
                        <div className="inline-flex flex-col items-center gap-1.5">
                          <FolderOpen size={26} className="text-slate-300" />
                          <span>
                            {members.length === 0
                              ? "Belum ada data member terdaftar di database."
                              : "Tidak ada member yang cocok dengan filter."}
                          </span>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredMembers.map((m, idx) => {
                      const isSelected = selectedId === m.id;
                      const badgeStyle =
                        m.status === "Aktif"
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : m.status === "Kurang Aktif"
                          ? "bg-amber-50 text-amber-700 border-amber-200"
                          : "bg-rose-50 text-rose-700 border-rose-200";

                      return (
                        <tr
                          key={m.id}
                          onClick={() => setSelectedId(m.id)}
                          className={`cursor-pointer transition-colors ${
                            isSelected
                              ? "bg-blue-50/70"
                              : "hover:bg-slate-50/80"
                          }`}
                        >
                          <td className="p-3.5 text-center">
                            <input
                              type="radio"
                              name="selectedMember"
                              checked={isSelected}
                              onChange={() => setSelectedId(m.id)}
                              className="accent-blue-600 w-4 h-4 cursor-pointer"
                            />
                          </td>
                          <td className="p-3.5 text-slate-400 font-mono">
                            {idx + 1}
                          </td>
                          <td className="p-3.5 font-bold text-slate-900">
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center text-[10px] font-black shrink-0 shadow-xs">
                                {getInitials(m.name)}
                              </div>
                              <span>{m.name}</span>
                            </div>
                          </td>
                          <td className="p-3.5 font-mono text-blue-700 font-bold">
                            <span className="inline-flex items-center gap-1">
                              <IdCard size={12} className="text-slate-400" />
                              {m.nim}
                            </span>
                          </td>
                          <td className="p-3.5 text-slate-600 font-mono">
                            <span className="inline-flex items-center gap-1">
                              <Phone size={11} className="text-slate-400" />
                              {m.phone || "-"}
                            </span>
                          </td>
                          <td className="p-3.5 text-slate-600">{m.gender}</td>
                          <td className="p-3.5 font-bold text-slate-800">
                            <span className="inline-flex items-center gap-1">
                              <Package size={12} className="text-blue-500" />
                              {m.package || "-"}
                            </span>
                          </td>
                          <td className="p-3.5">
                            <span
                              className={`px-2.5 py-1 rounded-full text-[10px] font-bold border inline-block ${badgeStyle}`}
                            >
                              {m.status}
                            </span>
                          </td>
                          <td className="p-3.5">
                            <div
                              className="flex items-center justify-center gap-1.5"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                onClick={() => handleOpenUbah(m)}
                                className="w-8 h-8 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-600 border border-amber-200/70 flex items-center justify-center transition cursor-pointer"
                                title="Edit Member"
                              >
                                <Pencil size={13} />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(m)}
                                className="w-8 h-8 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200/70 flex items-center justify-center transition cursor-pointer"
                                title="Hapus Member"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Footer Aksi */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pt-1">
              <span className="text-slate-500 text-[11px]">
                Menampilkan{" "}
                <strong className="text-slate-800">
                  {filteredMembers.length}
                </strong>{" "}
                dari{" "}
                <strong className="text-slate-800">{members.length}</strong>{" "}
                member
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!selectedMember}
                  onClick={() => handleOpenUbah()}
                  className="bg-amber-500 hover:bg-amber-600 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed text-white font-bold px-4 py-2.5 rounded-xl text-xs shadow-xs transition inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Pencil size={13} />
                  <span>Edit Terpilih</span>
                </button>
                <button
                  type="button"
                  disabled={!selectedMember}
                  onClick={() =>
                    selectedMember && setDeleteTarget(selectedMember)
                  }
                  className="bg-rose-500 hover:bg-rose-600 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed text-white font-bold px-4 py-2.5 rounded-xl text-xs shadow-xs transition inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 size={13} />
                  <span>Hapus Terpilih</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* MODE TAMBAH & UBAH */}
        {(mode === "tambah" || mode === "ubah") && (
          <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
              <div className="space-y-1.5">
                <label className="font-bold text-slate-700 block">
                  Nama Lengkap <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  placeholder="Contoh: Ahmad Fauzi"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 focus:bg-white transition font-medium"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-700 block">
                  NIM / ID Anggota <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.nim}
                  onChange={(e) =>
                    setFormData({ ...formData, nim: e.target.value })
                  }
                  placeholder="Contoh: GYM88-0015"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 focus:bg-white transition font-medium font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-700 block">
                  No. Handphone / WhatsApp
                </label>
                <input
                  type="text"
                  value={formData.phone}
                  onChange={(e) =>
                    setFormData({ ...formData, phone: e.target.value })
                  }
                  placeholder="Contoh: 081234567890"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 focus:bg-white transition font-medium"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-700 block">
                  Jenis Kelamin <span className="text-rose-500">*</span>
                </label>
                <select
                  value={formData.gender}
                  onChange={(e) =>
                    setFormData({ ...formData, gender: e.target.value })
                  }
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 focus:bg-white transition font-medium cursor-pointer"
                >
                  <option value="Laki-laki">Laki-laki</option>
                  <option value="Perempuan">Perempuan</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-700 block">
                  Paket Membership <span className="text-rose-500">*</span>
                </label>
                <select
                  value={formData.packageId}
                  onChange={(e) =>
                    setFormData({ ...formData, packageId: e.target.value })
                  }
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 focus:bg-white transition font-medium cursor-pointer"
                >
                  <option value="">-- Pilih Paket --</option>
                  {Array.isArray(packages) &&
                    packages.map((pkg) => (
                      <option key={pkg.id} value={pkg.id}>
                        {pkg.title} ({pkg.price})
                      </option>
                    ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-700 block">
                  Status Keaktifan <span className="text-rose-500">*</span>
                </label>
                <select
                  value={formData.status}
                  onChange={(e) =>
                    setFormData({ ...formData, status: e.target.value })
                  }
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 focus:bg-white transition font-medium cursor-pointer"
                >
                  <option value="Aktif">Aktif</option>
                  <option value="Kurang Aktif">Kurang Aktif</option>
                  <option value="Tidak Aktif">Tidak Aktif</option>
                </select>
              </div>
            </div>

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
                    <span>
                      {mode === "tambah"
                        ? "Simpan Data Baru ke Database"
                        : "Simpan Perubahan Database"}
                    </span>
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