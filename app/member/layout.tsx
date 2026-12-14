// app/member/layout.tsx
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ToastProvider, useToast } from "@/components/ToastProvider";

function MemberLayoutContent({ children }: { children: React.ReactNode }) {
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

  return (
    <div className="min-h-screen w-full bg-slate-50 flex flex-col md:flex-row overflow-x-hidden font-sans antialiased">
      {/* Sidebar Member - Fixed di Desktop, Tidak Menumpuk Konten */}
      <aside className="w-full md:w-62 md:fixed md:inset-y-0 md:left-0 z-40 bg-gradient-to-b from-blue-700 via-blue-800 to-blue-950 text-white p-4 flex flex-col space-y-1.5 shrink-0 shadow-xl">
        {/* Brand Logo & Title */}
        <div className="px-3 py-2.5 flex items-center space-x-3 mb-2">
          <div className="bg-white text-blue-800 font-black px-2.5 py-1 rounded-lg text-base tracking-wide shadow-sm">
            GYM 88
          </div>
          <span className="text-[11px] font-bold text-blue-100 uppercase tracking-wider">
            Member Portal
          </span>
        </div>

        {/* Section Title */}
        <div className="text-[11px] font-semibold text-blue-200/90 uppercase px-3 pt-1 pb-1.5 tracking-wider">
          Navigasi Member
        </div>

        {/* Navigation Links */}
        <NavLink
          href="/member/dashboard"
          icon="fa-house"
          label="Dashboard"
          active={pathname === "/member/dashboard"}
        />
        <NavLink
          href="/member/register"
          icon="fa-cart-plus"
          label="Pendaftaran"
          active={pathname === "/member/register"}
        />
        <NavLink
          href="/member/attendance"
          icon="fa-qrcode"
          label="Absen"
          active={pathname === "/member/attendance"}
        />
        <NavLink
          href="/member/history"
          icon="fa-clock-rotate-left"
          label="Riwayat Kehadiran"
          active={pathname === "/member/history"}
        />
        <NavLink
          href="/member/profile"
          icon="fa-user"
          label="Profil"
          active={pathname?.startsWith("/member/profile")}
        />

        {/* Logout Footer */}
        <div className="pt-4 md:mt-auto border-t border-blue-600/60">
          <button
            onClick={handleLogout}
            className="w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-semibold text-rose-100 hover:bg-rose-500/25 hover:text-white flex items-center space-x-3 transition-all duration-150 cursor-pointer group"
          >
            <i className="fa-solid fa-right-from-bracket w-4 text-center text-rose-200 group-hover:text-white transition-colors"></i>
            <span>Keluar</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area - Selalu Berjarak Aman dari Fixed Sidebar */}
      <main className="flex-1 min-w-0 w-full md:pl-64 bg-slate-50 p-4 sm:p-6 md:p-8 min-h-screen">
        <div className="max-w-7xl mx-auto w-full">{children}</div>
      </main>
    </div>
  );
}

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
          ? "bg-Blue-900 text-blue-800 shadow-sm font-bold"
          : "text-blue-50 hover:bg-blue-500/35 hover:text-blue-500 hover:translate-x-0.5"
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

export default function MemberLayout({ children }: { children: React.ReactNode }) {
  return (
    <ToastProvider>
      <MemberLayoutContent>{children}</MemberLayoutContent>
    </ToastProvider>
  );
}