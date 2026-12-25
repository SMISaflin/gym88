"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Plus,
  Trash2,
  Pencil,
  Check,
  Package,
  Sparkles,
  LoaderCircle,
  AlertTriangle,
  Tags,
  Layers,
} from "lucide-react";
import { useToast } from "@/components/ToastProvider";

interface GymPackage {
  id: string;
  title: string;
  price: string;
  desc: string[];
  popular: boolean;
}

export default function AdminPackagesPage() {
  const { showToast } = useToast();
  const [packages, setPackages] = useState<GymPackage[]>([]);
  const [loading, setLoading] = useState(true);

  // State untuk Modal Hapus Kustom
  const [deleteTarget, setDeleteTarget] = useState<GymPackage | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Ambil data murni dari API database
  const fetchPackages = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/admin/packages", { cache: "no-store" });
      const json = await res.json();
      if (json.success) {
        setPackages(Array.isArray(json.data) ? json.data : []);
      } else {
        showToast("Gagal memuat paket dari server.", "error");
      }
    } catch (error) {
      console.error(error);
      showToast("Terjadi kesalahan koneksi database.", "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchPackages();
  }, [fetchPackages]);

  // Eksekusi Hapus Paket via API
  const confirmDelete = async () => {
    if (!deleteTarget || isDeleting) return;

    try {
      setIsDeleting(true);
      const res = await fetch(`/api/admin/packages?id=${deleteTarget.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (json.success) {
        showToast("Paket membership berhasil dihapus!", "success");
        fetchPackages();
      } else {
        showToast(`Gagal menghapus: ${json.message}`, "error");
      }
    } catch (error) {
      showToast("Gagal menghapus paket dari database.", "error");
    } finally {
      setIsDeleting(false);
      setDeleteTarget(null);
    }
  };

  const popularCount = packages.filter((p) => p.popular).length;
  const regularCount = packages.length - popularCount;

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
                Hapus Paket Ini?
              </h3>
              <p className="text-slate-500 text-xs leading-relaxed">
                Paket{" "}
                <span className="font-bold text-slate-800">
                  {deleteTarget.title}
                </span>{" "}
                akan dihapus secara permanen dan tidak lagi tampil
                di halaman pendaftaran.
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
      <div className="bg-gradient-to-r from-blue-700 via-blue-800 to-indigo-800 rounded-3xl p-6 md:p-7 text-white shadow-md flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 bg-white/15 backdrop-blur-md px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider">
            <Tags size={12} />
            <span>Master Data Membership</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight">
            Paket Membership Gym 88
          </h1>
          <p className="text-blue-100 text-xs max-w-xl">
            Atur paket langganan, harga, badge populer, dan daftar fasilitas gym
            secara terpusat.
          </p>
        </div>

        <Link
          href="/admin/packages/form?mode=add"
          className="bg-blue-600 hover:bg-blue-50 text-blue-900 font-bold px-4 py-2.5 rounded-2xl text-xs transition shadow-sm inline-flex items-center gap-2 shrink-0"
        >
          <Plus size={15} />
          <span>Tambah Paket Baru</span>
        </Link>
      </div>

      {/* GRID PAKET MEMBERSHIP */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="bg-white border border-slate-200 rounded-3xl p-6 space-y-5 animate-pulse"
            >
              <div className="space-y-2.5">
                <div className="h-5 w-1/2 bg-slate-200 rounded-lg" />
                <div className="h-8 w-2/3 bg-slate-200 rounded-lg" />
              </div>
              <div className="space-y-2.5 pt-4 border-t border-slate-100">
                <div className="h-3.5 w-full bg-slate-100 rounded" />
                <div className="h-3.5 w-5/6 bg-slate-100 rounded" />
                <div className="h-3.5 w-4/6 bg-slate-100 rounded" />
              </div>
              <div className="flex gap-2 pt-4 border-t border-slate-100">
                <div className="h-9 flex-1 bg-slate-100 rounded-xl" />
                <div className="h-9 w-11 bg-slate-100 rounded-xl" />
              </div>
            </div>
          ))}
        </div>
      ) : packages.length === 0 ? (
        <div className="bg-white border border-dashed border-slate-300 rounded-3xl p-12 text-center space-y-4">
          <div className="w-14 h-14 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mx-auto">
            <Package size={26} />
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-black text-slate-900">
              Belum Ada Paket Tersedia
            </h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Tambahkan paket membership pertama Anda agar member dapat memilih
              paket dan melakukan pendaftaran.
            </p>
          </div>
          <Link
            href="/admin/packages/form?mode=add"
            className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold px-5 py-2.5 rounded-xl text-xs transition shadow-sm"
          >
            <Plus size={14} />
            <span>Tambah Paket Sekarang</span>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {packages.map((pkg) => (
            <div
              key={pkg.id}
              className={`relative rounded-3xl p-6 flex flex-col justify-between space-y-6 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg ${
                pkg.popular
                  ? "bg-gradient-to-b from-blue-50/70 via-white to-white border-2 border-blue-600 shadow-md"
                  : "bg-white border border-slate-200 shadow-xs"
              }`}
            >
              {/* TOP SECTION */}
              <div className="space-y-4">
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <h3 className="text-lg font-black text-slate-900 leading-snug">
                      {pkg.title}
                    </h3>
                    <span className="text-[10px] font-medium text-slate-400">
                      ID: {pkg.id}
                    </span>
                  </div>

                  {pkg.popular && (
                    <span className="bg-blue-600 text-white px-3 py-1 rounded-full text-[10px] font-bold inline-flex items-center gap-1 shadow-xs shrink-0">
                      <Sparkles size={11} />
                      <span>Populer</span>
                    </span>
                  )}
                </div>

                {/* HARGA */}
                <div
                  className={`rounded-2xl p-4 border ${
                    pkg.popular
                      ? "bg-blue-600 text-white border-blue-600"
                      : "bg-slate-50 text-slate-900 border-slate-100"
                  }`}
                >
                  <div className="text-2xl font-black tracking-tight">
                    {pkg.price}
                  </div>
                  <p
                    className={`text-[10px] mt-0.5 ${
                      pkg.popular ? "text-blue-100" : "text-slate-500"
                    }`}
                  >
                    per periode / bulan
                  </p>
                </div>

                {/* LIST FASILITAS */}
                <div className="space-y-2.5 pt-1">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Fasilitas Termasuk ({pkg.desc.length})
                  </p>
                  <ul className="space-y-2 text-xs text-slate-700">
                    {pkg.desc.map((d, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <div
                          className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                            pkg.popular
                              ? "bg-blue-100 text-blue-700"
                              : "bg-emerald-50 text-emerald-600"
                          }`}
                        >
                          <Check size={10} strokeWidth={3} />
                        </div>
                        <span className="leading-snug">{d}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* AKSI CARD */}
              <div className="flex gap-2 pt-4 border-t border-slate-100">
                <Link
                  href={`/admin/packages/form?mode=edit&id=${pkg.id}`}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-800 py-2.5 rounded-xl text-xs font-bold transition border border-slate-200/70 inline-flex items-center justify-center gap-1.5"
                >
                  <Pencil size={13} />
                  <span>Edit Paket</span>
                </Link>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(pkg)}
                  className="bg-rose-50 hover:bg-rose-100 text-rose-600 px-3.5 py-2.5 rounded-xl text-xs font-bold transition border border-rose-200/70 inline-flex items-center justify-center cursor-pointer"
                  title="Hapus Paket"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}