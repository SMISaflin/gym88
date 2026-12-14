
"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ToastProvider, useToast } from "@/components/ToastProvider";

function AdminLayoutContent({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { showToast } = useToast();

  const handleLogout = async () => {
    try {
      const res = await fetch("/api/auth/logout", {
        method: "POST",
      });

      if (res.ok) {
        showToast("Berhasil keluar dari akun.", "success");

        setTimeout(() => {
          router.push("/login");
          router.refresh();
        }, 800);
      } else {
        showToast("Gagal melakukan logout.", "error");
      }
    } catch (error) {
      showToast("Terjadi kesalahan pada server.", "error");
    }
  };

  const isProfileActive = pathname?.startsWith("/admin/profile");

  return (
    <div className="min-h-screen w-full bg-slate-50 flex flex-col md:flex-row overflow-x-hidden font-sans antialiased">

      {/* Sidebar Admin */}
      <aside className="w-full md:w-62 md:fixed md:inset-y-0 md:left-0 z-40 bg-gradient-to-b from-blue-700 via-blue-800 to-blue-950 text-white p-4 flex flex-col space-y-1.5 shrink-0 shadow-xl">

        {/* Brand Logo */}
        <div className="px-3 py-2.5 flex items-center space-x-3 mb-2">
          <div className="bg-white text-blue-800 font-black px-2.5 py-1 rounded-lg text-base tracking-wide shadow-sm">
            GYM 88
          </div>
          <span className="text-[11px] font-bold text-blue-100 uppercase tracking-wider">
            Admin Panel
          </span>
        </div>

        {/* Section Title */}
        <div className="text-[11px] font-semibold text-blue-200/90 uppercase px-3 pt-1 pb-1.5 tracking-wider">
          Navigasi Utama
        </div>

        {/* Navigation Links */}
        <NavLink
          href="/admin/dashboard"
          icon="fa-chart-pie"
          label="Dashboard"
          active={pathname === "/admin/dashboard"}
        />

        <NavLink
          href="/admin/members"
          icon="fa-users"
          label="Data Member"
          active={pathname?.startsWith("/admin/members")}
        />

        <NavLink
          href="/admin/attendance"
          icon="fa-calendar-check"
          label="Absensi & Presensi"
          active={pathname?.startsWith("/admin/attendance")}
        />

        <NavLink
          href="/admin/personal-training"
          icon="fa-filter-circle-dollar"
          label="Personal Training"
          active={pathname?.startsWith("/admin/personal-training")}
        />

        <NavLink
          href="/admin/packages"
          icon="fa-tags"
          label="Paket Membership"
          active={pathname?.startsWith("/admin/packages")}
        />

        <NavLink
          href="/admin/transactions"
          icon="fa-exchange-alt"
          label="Transaksi"
          active={pathname?.startsWith("/admin/transactions")}
        />

        <NavLink
          href="/admin/reports"
          icon="fa-file-invoice-dollar"
          label="Laporan"
          active={pathname?.startsWith("/admin/reports")}
        />

        {/* Footer */}
        <div className="pt-4 md:mt-auto border-t border-blue-600/60 space-y-1.5">

          <div className="px-3 py-1 text-[11px] font-semibold uppercase text-blue-200/90 tracking-wider">
            Pengaturan Akun
          </div>

          {/* Profil Admin */}
          <Link
            href="/admin/profile"
            title="Profil Saya"
            className={`group w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-semibold flex items-center space-x-3 transition-all duration-150 ${
              isProfileActive
                ? "bg-white text-blue-800 shadow-sm font-bold"
                : "text-blue-50 hover:bg-blue-500/35 hover:text-white hover:translate-x-0.5"
            }`}
          >
            <div
              className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                isProfileActive
                  ? "bg-blue-100 text-blue-800"
                  : "bg-blue-600/70 text-blue-100 group-hover:bg-blue-500/50 group-hover:text-white"
              }`}
            >
              <i className="fa-solid fa-user-shield text-xs"></i>
            </div>

            <div className="truncate">
              <span className="block leading-tight truncate">
                Profil Saya
              </span>

              <span
                className={`text-[11px] font-medium block truncate transition-colors ${
                  isProfileActive
                    ? "text-blue-600"
                    : "text-blue-200/90 group-hover:text-white"
                }`}
              >
                Admin Administrator
              </span>
            </div>
          </Link>

          {/* Logout */}
          <button
            onClick={handleLogout}
            className="group w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-semibold text-rose-100 hover:bg-rose-500/25 hover:text-white flex items-center space-x-3 transition-all duration-150 cursor-pointer"
          >
            <div className="w-7 h-7 rounded-lg bg-rose-500/20 text-rose-200 group-hover:bg-rose-500/35 group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
              <i className="fa-solid fa-right-from-bracket text-xs"></i>
            </div>

            <span>Keluar</span>
          </button>

        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 w-full md:pl-64 bg-slate-50 p-4 sm:p-6 md:p-8 min-h-screen">
        <div className="max-w-7xl mx-auto w-full">
          {children}
        </div>
      </main>

    </div>
  );
}

// Navigation Component
function NavLink({
  href,
  icon,
  label,
  active,
}: {
  href: string;
  icon: string;
  label: string;
  active?: boolean;
}) {
  return (
    <Link
      href={href}
      title={label}
      className={`group w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-semibold tracking-normal transition-all duration-150 flex items-center space-x-3 ${
        active
          ? "bg-blue-900 text-blue-800 shadow-sm font-bold"
          : "text-blue-50 hover:bg-blue-500/35 hover:text-white hover:translate-x-0.5"
      }`}
    >
      <i
        className={`fa-solid ${icon} w-4 text-center transition-colors ${
          active
            ? "text-blue-800"
            : "text-blue-200 group-hover:text-white"
        }`}
      ></i>

      <span className="truncate">{label}</span>
    </Link>
  );
}

// Loading Fallback
function AdminLayoutFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <div className="flex flex-col items-center gap-3">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-sm text-slate-500 font-medium">
          Memuat Admin Panel...
        </p>
      </div>
    </div>
  );
}

// Main Layout
export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ToastProvider>
      <Suspense fallback={<AdminLayoutFallback />}>
        <AdminLayoutContent>
          {children}
        </AdminLayoutContent>
      </Suspense>
    </ToastProvider>
  );
}
