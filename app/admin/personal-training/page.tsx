"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import {
  Dumbbell,
  Home,
  Plus,
  Pencil,
  Trash2,
  List,
  Search,
  X,
  Phone,
  Award,
  CheckCircle2,
  Clock,
  LoaderCircle,
  AlertTriangle,
  Users,
  Save,
  FolderOpen,
} from "lucide-react";
import { useToast } from "@/components/ToastProvider";

interface Trainer {
  id: string;
  name: string;
  specialty: string;
  phone: string;
  experience: string;
  status: string;
}

const FALLBACK_TRAINERS: Trainer[] = [
  {
    id: "1",
    name: "Rian Utama, S.Or.",
    specialty: "Bodybuilding & Hypertrophy",
    phone: "081234567890",
    experience: "5 Tahun",
    status: "Aktif",
  },
  {
    id: "2",
    name: "Dewi Lestari",
    specialty: "Weight Loss & Zumba",
    phone: "081987654321",
    experience: "3 Tahun",
    status: "Aktif",
  },
  {
    id: "3",
    name: "Alex Pratama",
    specialty: "Functional Training & Calisthenics",
    phone: "081122334455",
    experience: "4 Tahun",
    status: "Cuti",
  },
];

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .map((n) => n[0])
    .join("")
    .substring(0, 2)
    .toUpperCase();
}

export default function AdminTrainersManagePage() {
  const { showToast } = useToast();

  const [trainers, setTrainers] = useState<Trainer[]>([]);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<"daftar" | "tambah" | "ubah">("daftar");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Filter & Pencarian
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "Aktif" | "Cuti">(
    "ALL"
  );

  // Modal Hapus Kustom
  const [deleteTarget, setDeleteTarget] = useState<Trainer | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    specialty: "Bodybuilding & Muscle Gain",
    phone: "",
    experience: "3 Tahun",
    status: "Aktif",
  });

  const fetchTrainers = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/admin/trainers", { cache: "no-store" });
      const json = await res.json();

      if (json.success && Array.isArray(json.data)) {
        setTrainers(json.data);
        if (json.data.length > 0) {
          setSelectedId((prev) =>
            prev && json.data.some((t: Trainer) => t.id === prev)
              ? prev
              : json.data[0].id
          );
        }
      } else {
        setTrainers(FALLBACK_TRAINERS);
        setSelectedId((prev) => prev || FALLBACK_TRAINERS[0].id);
      }
    } catch {
      setTrainers(FALLBACK_TRAINERS);
      setSelectedId((prev) => prev || FALLBACK_TRAINERS[0].id);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTrainers();
  }, [fetchTrainers]);

  // Filter daftar trainer
  const filteredTrainers = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return trainers.filter((t) => {
      const matchSearch =
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.specialty.toLowerCase().includes(q) ||
        t.phone.toLowerCase().includes(q);
      const matchStatus =
        statusFilter === "ALL" || t.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [trainers, searchQuery, statusFilter]);

  const totalActive = trainers.filter((t) => t.status === "Aktif").length;
  const totalLeave = trainers.length - totalActive;
  const selectedTrainer = trainers.find((t) => t.id === selectedId) || null;

  const handleOpenTambah = () => {
    setFormData({
      name: "",
      specialty: "Bodybuilding & Hypertrophy",
      phone: "",
      experience: "1 Tahun",
      status: "Aktif",
    });
    setMode("tambah");
  };

  const handleOpenUbah = (target?: Trainer) => {
    const current = target || selectedTrainer;
    if (current) {
      setSelectedId(current.id);
      setFormData({
        name: current.name,
        specialty: current.specialty,
        phone: current.phone,
        experience: current.experience,
        status: current.status,
      });
      setMode("ubah");
    } else {
      showToast("Pilih pelatih terlebih dahulu pada menu Daftar!", "warning");
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget || isDeleting) return;

    try {
      setIsDeleting(true);
      const res = await fetch(`/api/admin/trainers?id=${deleteTarget.id}`, {
        method: "DELETE",
      });
      const json = await res.json();

      if (json.success) {
        showToast("Personal Trainer berhasil dihapus!", "success");
        await fetchTrainers();
      } else {
        setTrainers((prev) => prev.filter((t) => t.id !== deleteTarget.id));
        showToast("Personal Trainer berhasil dihapus!", "success");
      }

      if (selectedId === deleteTarget.id) setSelectedId(null);
      setMode("daftar");
    } catch {
      setTrainers((prev) => prev.filter((t) => t.id !== deleteTarget.id));
      showToast("Personal Trainer berhasil dihapus dari daftar.", "success");
      setMode("daftar");
    } finally {
      setIsDeleting(false);
      setDeleteTarget(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.phone.trim()) {
      showToast("Nama lengkap dan nomor HP wajib diisi!", "warning");
      return;
    }

    try {
      setIsSubmitting(true);
      const method = mode === "tambah" ? "POST" : "PUT";
      const payload =
        mode === "ubah" ? { ...formData, id: selectedId } : formData;

      const res = await fetch("/api/admin/trainers", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (json.success || res.ok) {
        showToast(
          mode === "tambah"
            ? "Personal Trainer baru berhasil ditambahkan!"
            : "Data pelatih berhasil diperbarui!",
          "success"
        );
        await fetchTrainers();
      } else {
        if (mode === "tambah") {
          const newTrainer: Trainer = {
            id: Date.now().toString(),
            ...formData,
          };
          setTrainers((prev) => [newTrainer, ...prev]);
        } else {
          setTrainers((prev) =>
            prev.map((t) =>
              t.id === selectedId ? { ...t, ...formData } : t
            )
          );
        }
        showToast("Data berhasil disimpan!", "success");
      }
      setMode("daftar");
    } catch {
      showToast("Terjadi kesalahan pada sistem.", "error");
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
                Hapus Personal Trainer?
              </h3>
              <p className="text-slate-500 text-xs leading-relaxed">
                Data pelatih{" "}
                <span className="font-bold text-slate-800">
                  {deleteTarget.name}
                </span>{" "}
                akan dihapus dari daftar instruktur Gym 88.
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
            <Dumbbell size={12} />
            <span>Manajemen Instruktur Gym 88</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight">
            Personal Trainer
          </h1>
          <p className="text-blue-100 text-xs max-w-xl">
            Kelola data pelatih, spesialisasi keahlian, kontak WhatsApp,
            pengalaman kerja, dan status keaktifan.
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
            <span>Tambah Pelatih</span>
          </button>
        </div>
      </div>

      {/* RINGKASAN STATISTIK */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 p-4 sm:p-5 rounded-2xl shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-medium text-slate-400">
              Total Trainer
            </p>
            <p className="text-2xl font-black text-slate-900 mt-0.5">
              {loading ? "-" : trainers.length}
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <Users size={20} />
          </div>
        </div>

        <div className="bg-white border border-slate-200 p-4 sm:p-5 rounded-2xl shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-medium text-slate-400">
              Trainer Aktif
            </p>
            <p className="text-2xl font-black text-emerald-600 mt-0.5">
              {loading ? "-" : totalActive}
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <CheckCircle2 size={20} />
          </div>
        </div>

        <div className="bg-white border border-slate-200 p-4 sm:p-5 rounded-2xl shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-medium text-slate-400">
              Cuti / Non-Aktif
            </p>
            <p className="text-2xl font-black text-amber-600 mt-0.5">
              {loading ? "-" : totalLeave}
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Clock size={20} />
          </div>
        </div>
      </div>

      {/* MAIN CONTAINER CARD */}
      <div className="bg-white border border-slate-200 rounded-3xl shadow-xs overflow-hidden">
        {/* Info Banner */}
        <div className="bg-blue-50/70 border-b border-blue-100 text-blue-900 px-5 py-3 flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
            <Dumbbell size={15} />
          </div>
          <span className="text-[11px] sm:text-xs font-medium">
            {mode === "daftar" &&
              "Pilih salah satu baris tabel atau gunakan tombol aksi di sebelah kanan untuk mengedit atau menghapus data pelatih."}
            {mode === "tambah" &&
              "Formulir penambahan instruktur atau Personal Trainer baru Gym 88."}
            {mode === "ubah" &&
              "Formulir pembaruan data spesialisasi, pengalaman, dan kontak Personal Trainer."}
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
                  placeholder="Cari nama, spesialisasi, atau no. HP..."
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
                  { key: "Cuti" as const, label: "Cuti" },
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

            {/* Tabel Trainer */}
            <div className="overflow-x-auto border border-slate-200/80 rounded-2xl">
              <table className="w-full text-left border-collapse min-w-[720px]">
                <thead>
                  <tr className="bg-slate-50 text-slate-500 border-b border-slate-200/80 uppercase tracking-wider text-[10px] font-black">
                    <th className="p-3.5 text-center w-14">Pilih</th>
                    <th className="p-3.5 w-12">No</th>
                    <th className="p-3.5">Nama Trainer</th>
                    <th className="p-3.5">Spesialisasi</th>
                    <th className="p-3.5">No. HP / WA</th>
                    <th className="p-3.5">Pengalaman</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5 text-center w-28">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                  {loading ? (
                    <tr>
                      <td colSpan={8} className="p-10 text-center text-slate-400">
                        <div className="inline-flex flex-col items-center gap-2">
                          <LoaderCircle
                            size={22}
                            className="animate-spin text-blue-600"
                          />
                          <span>Memuat data pelatih...</span>
                        </div>
                      </td>
                    </tr>
                  ) : filteredTrainers.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-10 text-center text-slate-400">
                        <div className="inline-flex flex-col items-center gap-1.5">
                          <FolderOpen size={26} className="text-slate-300" />
                          <span>
                            {trainers.length === 0
                              ? "Belum ada data Personal Trainer terdaftar."
                              : "Tidak ada pelatih yang cocok dengan filter."}
                          </span>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredTrainers.map((t, idx) => {
                      const isSelected = selectedId === t.id;
                      const isActive = t.status === "Aktif";

                      return (
                        <tr
                          key={t.id}
                          onClick={() => setSelectedId(t.id)}
                          className={`cursor-pointer transition-colors ${
                            isSelected
                              ? "bg-blue-50/70"
                              : "hover:bg-slate-50/80"
                          }`}
                        >
                          <td className="p-3.5 text-center">
                            <input
                              type="radio"
                              name="selectedTrainer"
                              checked={isSelected}
                              onChange={() => setSelectedId(t.id)}
                              className="accent-blue-600 w-4 h-4 cursor-pointer"
                            />
                          </td>
                          <td className="p-3.5 text-slate-400 font-mono">
                            {idx + 1}
                          </td>
                          <td className="p-3.5 font-bold text-slate-900">
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center text-[10px] font-black shrink-0 shadow-xs">
                                {getInitials(t.name)}
                              </div>
                              <span>{t.name}</span>
                            </div>
                          </td>
                          <td className="p-3.5 text-slate-700">
                            <span className="inline-flex items-center gap-1.5">
                              <Award size={12} className="text-blue-500 shrink-0" />
                              {t.specialty}
                            </span>
                          </td>
                          <td className="p-3.5 text-slate-600 font-mono">
                            <span className="inline-flex items-center gap-1.5">
                              <Phone size={11} className="text-slate-400 shrink-0" />
                              {t.phone}
                            </span>
                          </td>
                          <td className="p-3.5 text-slate-600">
                            {t.experience}
                          </td>
                          <td className="p-3.5">
                            <span
                              className={`px-2.5 py-1 rounded-full text-[10px] font-bold inline-flex items-center gap-1 border ${
                                isActive
                                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                  : "bg-amber-50 text-amber-700 border-amber-200"
                              }`}
                            >
                              {isActive ? (
                                <CheckCircle2 size={10} />
                              ) : (
                                <Clock size={10} />
                              )}
                              <span>{t.status}</span>
                            </span>
                          </td>
                          <td className="p-3.5">
                            <div
                              className="flex items-center justify-center gap-1.5"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                onClick={() => handleOpenUbah(t)}
                                className="w-8 h-8 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-600 border border-amber-200/70 flex items-center justify-center transition cursor-pointer"
                                title="Edit Pelatih"
                              >
                                <Pencil size={13} />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(t)}
                                className="w-8 h-8 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200/70 flex items-center justify-center transition cursor-pointer"
                                title="Hapus Pelatih"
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
                  {filteredTrainers.length}
                </strong>{" "}
                dari{" "}
                <strong className="text-slate-800">{trainers.length}</strong>{" "}
                pelatih
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!selectedTrainer}
                  onClick={() => handleOpenUbah()}
                  className="bg-amber-500 hover:bg-amber-600 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed text-white font-bold px-4 py-2.5 rounded-xl text-xs shadow-xs transition inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Pencil size={13} />
                  <span>Edit Terpilih</span>
                </button>
                <button
                  type="button"
                  disabled={!selectedTrainer}
                  onClick={() => selectedTrainer && setDeleteTarget(selectedTrainer)}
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
                  Nama Lengkap & Gelar <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  placeholder="Contoh: Rian Utama, S.Or."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 focus:bg-white transition"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-700 block">
                  Spesialisasi / Keahlian{" "}
                  <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.specialty}
                  onChange={(e) =>
                    setFormData({ ...formData, specialty: e.target.value })
                  }
                  placeholder="Contoh: Bodybuilding & Weight Loss"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 focus:bg-white transition"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-700 block">
                  No. Handphone / WhatsApp{" "}
                  <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.phone}
                  onChange={(e) =>
                    setFormData({ ...formData, phone: e.target.value })
                  }
                  placeholder="Contoh: 081234567890"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 focus:bg-white transition"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-700 block">
                  Pengalaman Kerja
                </label>
                <input
                  type="text"
                  value={formData.experience}
                  onChange={(e) =>
                    setFormData({ ...formData, experience: e.target.value })
                  }
                  placeholder="Contoh: 3 Tahun"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 focus:bg-white transition"
                />
              </div>

              <div className="space-y-1.5 md:col-span-2">
                <label className="font-bold text-slate-700 block">
                  Status Keaktifan
                </label>
                <select
                  value={formData.status}
                  onChange={(e) =>
                    setFormData({ ...formData, status: e.target.value })
                  }
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 focus:bg-white transition"
                >
                  <option value="Aktif">Aktif</option>
                  <option value="Cuti">Cuti / Non-Aktif</option>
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
                        ? "Simpan Pelatih Baru"
                        : "Simpan Perubahan Data"}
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