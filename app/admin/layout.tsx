
"use client";

import { Suspense, useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  CalendarCheck,
  Dumbbell,
  Tags,
  ArrowLeftRight,
  FileText,
  LogOut,
  LoaderCircle,
  ChevronRight,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { ToastProvider, useToast } from "@/components/ToastProvider";

type AdminProfile = {
  name?: string;
  email?: string;
  image?: string | null;
};

function AdminLayoutContent({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { showToast } = useToast();

  const [profile, setProfile] = useState<AdminProfile>({
    name: "Administrator",
    email: "Admin Gym88",
    image: null,
  });

  const [imageError, setImageError] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const isProfileActive = pathname?.startsWith("/admin/profile");

  // Ambil profil admin dari API
  useEffect(() => {
    let active = true;

    const fetchProfile = async () => {
  try {
    const res = await fetch(
      "/api/profile?email=admin@gym88.com",
      {
        method: "GET",
        cache: "no-store",
      }
    );

    const data = await res.json();

    if (!res.ok) {
      console.error("API Profile Error:", data);
      throw new Error(
        data.message || data.error || "Gagal mengambil profil admin"
      );
    }

    const admin = data.profile ?? data.user ?? data;

    setProfile({
      name: admin.name || "Administrator",
      email: admin.email || "Admin Gym88",
      image:
        admin.image ||
        admin.photo ||
        admin.profileImage ||
        null,
    });

    setImageError(false);

  } catch (error) {
    console.error("Gagal mengambil profil:", error);
  }
};

    fetchProfile();

    return () => {
      active = false;
    };
  }, []);

  // URL foto profil
  const profileImage = profile.image
    ? profile.image.startsWith("http") ||
      profile.image.startsWith("/")
      ? profile.image
      : `/uploads/profiles/${profile.image}`
    : null;

  const navigation: {
    href: string;
    icon: LucideIcon;
    label: string;
  }[] = [
    {
      href: "/admin/dashboard",
      icon: LayoutDashboard,
      label: "Dashboard",
    },
    {
      href: "/admin/members",
      icon: Users,
      label: "Data Member",
    },
    {
      href: "/admin/attendance",
      icon: CalendarCheck,
      label: "Absensi & Presensi",
    },
    {
      href: "/admin/personal-training",
      icon: Dumbbell,
      label: "Personal Training",
    },
    {
      href: "/admin/packages",
      icon: Tags,
      label: "Paket Membership",
    },
    {
      href: "/admin/transactions",
      icon: ArrowLeftRight,
      label: "Transaksi",
    },
    {
      href: "/admin/reports",
      icon: FileText,
      label: "Laporan",
    },
  ];

  const currentPage =
    navigation.find((item) =>
      item.href === "/admin/dashboard"
        ? pathname === item.href
        : pathname?.startsWith(item.href)
    )?.label || (isProfileActive ? "Profil Saya" : "Admin Panel");

  const handleLogout = async () => {
    if (loggingOut) return;

    const confirmed = window.confirm(
      "Apakah kamu yakin ingin keluar dari akun Admin Gym88?"
    );

    if (!confirmed) return;

    try {
      setLoggingOut(true);

      const res = await fetch("/api/auth/logout", {
        method: "POST",
      });

      if (res.ok) {
        showToast("Berhasil keluar dari akun.", "success");

        setTimeout(() => {
          router.replace("/login");
          router.refresh();
        }, 800);
      } else {
        showToast("Gagal melakukan logout.", "error");
        setLoggingOut(false);
      }
    } catch (error) {
      console.error("Logout error:", error);
      showToast("Terjadi kesalahan pada server.", "error");
      setLoggingOut(false);
    }
  };

  // Komponen avatar admin
  const AdminAvatar = ({
    size = "w-9 h-9",
  }: {
    size?: string;
  }) => {
    if (!profileImage || imageError) {
      return (
        <div
          className={`${size} rounded-full bg-blue-100 text-blue-800 flex items-center justify-center font-black text-xs border border-blue-200 shrink-0`}
        >
          AD
        </div>
      );
    }

    return (
      <img
        key={profileImage}
        src={profileImage}
        alt="Foto Profil Admin"
        onError={() => setImageError(true)}
        className={`${size} rounded-full object-cover border border-slate-200 shrink-0`}
      />
    );
  };

  return (
    <div className="h-screen w-full bg-slate-50 flex overflow-hidden font-sans antialiased">

      {/* SIDEBAR */}
      <aside className="w-64 h-screen fixed inset-y-0 left-0 z-40 bg-gradient-to-b from-blue-700 via-blue-800 to-blue-950 text-white p-3 flex flex-col overflow-hidden shadow-xl">

        {/* BRAND */}
        <div className="px-3 py-2 flex items-center gap-2.5 mb-2 shrink-0">
          <div className="bg-white text-blue-800 font-black px-2.5 py-1 rounded-lg text-base tracking-wide shadow-sm">
            GYM 88
          </div>

          <div>
            <span className="text-[11px] font-bold text-blue-100 uppercase tracking-wider block">
              Admin Panel
            </span>
            <span className="text-[10px] text-blue-300">
              Management System
            </span>
          </div>
        </div>

        {/* SECTION TITLE */}
        <div className="text-[10px] font-semibold text-blue-200/90 uppercase px-3 pt-1 pb-2 tracking-wider shrink-0">
          Navigasi Utama
        </div>

        {/* NAVIGATION */}
        <nav className="flex-1 min-h-0 space-y-0.5 overflow-hidden">
          {navigation.map((item) => {
            const active =
              item.href === "/admin/dashboard"
                ? pathname === item.href
                : pathname?.startsWith(item.href);

            return (
              <NavLink
                key={item.href}
                href={item.href}
                icon={item.icon}
                label={item.label}
                active={active}
              />
            );
          })}
        </nav>

        {/* FOOTER SIDEBAR */}
        <div className="pt-3 mt-3 border-t border-blue-600/60 space-y-1.5 shrink-0">

          <div className="px-3 py-1 text-[10px] font-bold uppercase text-blue-200/90 tracking-widest">
            Pengaturan Akun
          </div>

          {/* PROFIL ADMIN */}
          <Link
            href="/admin/profile"
            title="Profil Saya"
            className={`group w-full px-3 py-2 rounded-lg flex items-center gap-2.5 transition-all duration-200 ${
              isProfileActive
                ? "bg-white text-blue-800 shadow-sm"
                : "text-blue-50 hover:bg-blue-500/35 hover:text-white"
            }`}
          >
            <AdminAvatar />

            <div className="flex-1 min-w-0">
              <span className="block text-xs font-bold truncate">
                {profile.name}
              </span>

              <span
                className={`block text-[10px] truncate mt-0.5 ${
                  isProfileActive
                    ? "text-blue-600"
                    : "text-blue-200 group-hover:text-white"
                }`}
              >
                {profile.email}
              </span>
            </div>

            <ChevronRight size={14} className="opacity-50" />
          </Link>

          {/* LOGOUT */}
          <button
            onClick={handleLogout}
            disabled={loggingOut}
            className="group w-full text-left px-3 py-2 rounded-lg text-xs font-semibold text-rose-100 hover:bg-rose-500/25 hover:text-white flex items-center gap-2.5 transition-all duration-150 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <div className="w-8 h-8 rounded-lg bg-rose-500/20 text-rose-200 group-hover:bg-rose-500/35 group-hover:text-white flex items-center justify-center shrink-0">
              {loggingOut ? (
                <LoaderCircle size={17} className="animate-spin" />
              ) : (
                <LogOut size={17} />
              )}
            </div>

            <span>
              {loggingOut ? "Sedang Keluar..." : "Keluar"}
            </span>
          </button>
        </div>

        {/* COPYRIGHT */}
        <div className="text-center pt-3 shrink-0">
          <p className="text-[9px] text-blue-300/60">
            GYM 88 Management System
          </p>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="flex-1 min-w-0 ml-64 h-screen overflow-y-auto overflow-x-hidden bg-slate-50">

        {/* TOPBAR */}
        <header className="h-14 bg-white border-b border-slate-200 flex items-center justify-between px-4 sm:px-5 sticky top-0 z-30 shrink-0">

          <div>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
              Admin / {currentPage}
            </p>

            <h2 className="text-sm font-black text-slate-800">
              {currentPage}
            </h2>
          </div>

          {/* PROFIL TOPBAR */}
          <div className="flex items-center gap-2.5">
            <div className="text-right">
              <p className="text-xs font-bold text-slate-800">
                {profile.name}
              </p>
              <p className="text-[10px] text-slate-400">
                {profile.email}
              </p>
            </div>

            <AdminAvatar />
          </div>
        </header>

        {/* PAGE CONTENT */}
        <div className="p-3 sm:p-4 md:p-5">
          <div className="w-full">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}

function NavLink({
  href,
  icon: Icon,
  label,
  active,
}: {
  href: string;
  icon: LucideIcon;
  label: string;
  active?: boolean;
}) {
  return (
    <Link
      href={href}
      title={label}
      className={`group w-full px-3 py-2 rounded-lg text-xs font-semibold transition-all duration-200 flex items-center gap-2.5 ${
        active
          ? "bg-blue-600 text-blue-900 shadow-sm font-bold"
          : "text-blue-50 hover:bg-blue-500/35 hover:text-white"
      }`}
    >
      <div
        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
          active
            ? "bg-blue-100 text-blue-800"
            : "bg-blue-600/50 text-blue-200 group-hover:bg-blue-500/60 group-hover:text-white"
        }`}
      >
        <Icon size={16} />
      </div>

      <span className="truncate">{label}</span>

      {active && (
        <ChevronRight size={13} className="ml-auto text-blue-600" />
      )}
    </Link>
  );
}

function AdminLayoutFallback() {
  return (
    <div className="h-screen flex items-center justify-center bg-slate-50">
      <div className="flex flex-col items-center gap-3">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />

        <p className="text-sm text-slate-500 font-medium">
          Memuat Admin Panel...
        </p>
      </div>
    </div>
  );
}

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
