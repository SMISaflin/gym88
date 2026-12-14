// app/api/member/dashboard/route.ts
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";

async function getSessionUser(request: Request) {
  const cookieStore = await cookies();

  const userId =
    cookieStore.get("gym88_user_id")?.value ||
    cookieStore.get("userId")?.value ||
    cookieStore.get("user_id")?.value ||
    request.headers.get("x-user-id") ||
    "";

  const email =
    cookieStore.get("gym88_user_email")?.value ||
    cookieStore.get("user_email")?.value ||
    cookieStore.get("email")?.value ||
    request.headers.get("x-user-email") ||
    "";

  if (userId) {
    const userById = await prisma.user.findUnique({
      where: { id: userId },
      include: { profile: true },
    });
    if (userById) return userById;
  }

  if (email) {
    const normalizedEmail = decodeURIComponent(email).trim().toLowerCase();
    const userByEmail = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      include: { profile: true },
    });
    if (userByEmail) return userByEmail;
  }

  return null;
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const rawMemberCode = searchParams.get("memberCode");
    const rawEmail = searchParams.get("email");

    const memberCode =
      rawMemberCode && rawMemberCode !== "undefined" && rawMemberCode !== "null"
        ? rawMemberCode.trim()
        : "";
    const email =
      rawEmail && rawEmail !== "undefined" && rawEmail !== "null"
        ? rawEmail.trim().toLowerCase()
        : "";

    const sessionUser = await getSessionUser(request);

    if (!memberCode && !email && !sessionUser) {
      return NextResponse.json(
        { success: false, message: "Identitas member belum ditemukan." },
        { status: 404 }
      );
    }

    if (sessionUser && sessionUser.role === "ADMIN") {
      return NextResponse.json(
        { success: false, message: "Akun admin bukan akun member." },
        { status: 403 }
      );
    }

    // Cegah akses lintas akun jika sesi aktif berbeda dengan parameter yang diminta
    if (sessionUser) {
      if (email && email !== sessionUser.email.toLowerCase()) {
        return NextResponse.json(
          { success: false, message: "Akses ditolak: data dashboard milik akun lain." },
          { status: 403 }
        );
      }

      if (
        memberCode &&
        sessionUser.profile?.memberCode &&
        memberCode !== sessionUser.profile.memberCode
      ) {
        return NextResponse.json(
          { success: false, message: "Akses ditolak: data dashboard milik akun lain." },
          { status: 403 }
        );
      }
    }

    let memberProfile = null;
    let memberEmail = "-";

    if (sessionUser) {
      memberProfile = sessionUser.profile || null;
      memberEmail = sessionUser.email;
    } else if (email) {
      const user = await prisma.user.findUnique({
        where: { email },
        include: { profile: true },
      });

      if (user && user.role !== "ADMIN") {
        memberProfile = user.profile || null;
        memberEmail = user.email;
      }
    } else if (memberCode) {
      memberProfile = await prisma.memberProfile.findFirst({
        where: {
          memberCode,
          NOT: {
            OR: [
              { user: { role: "ADMIN" } },
              { memberCode: { startsWith: "ADM-" } },
            ],
          },
        },
        include: { user: true },
      });
      memberEmail = memberProfile?.user?.email || "-";
    }

    if (!memberProfile) {
      return NextResponse.json(
        { success: false, message: "Member tidak ditemukan" },
        { status: 404 }
      );
    }

    // Ambil data absensi khusus milik memberProfile.id ini saja
    const attendances = await prisma.attendance.findMany({
      where: { memberProfileId: memberProfile.id },
      orderBy: { date: "desc" },
    });

    const now = new Date();
    const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();

    const monthlyAttendance = attendances.filter(
      (att) => new Date(att.date) >= firstDayOfMonth
    ).length;

    // Hitung tren 7 hari terakhir secara dinamis dari database milik member ini
    const daysOfWeek = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
    const weeklyData = [];

    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      d.setHours(0, 0, 0, 0);

      const nextD = new Date(d);
      nextD.setDate(d.getDate() + 1);

      const found = attendances.find((att) => {
        const attDate = new Date(att.date);
        return attDate >= d && attDate < nextD;
      });

      const dayName = daysOfWeek[d.getDay()];
      const dateStr = d.toLocaleDateString("id-ID", { day: "2-digit", month: "short" });
      const isToday = i === 0;

      weeklyData.push({
        day: dayName,
        duration: found ? found.durationMinutes || 60 : 0,
        visits: found ? 1 : 0,
        status: found ? "Hadir" : isToday ? "Rencana" : "Absen",
        date: dateStr,
        isToday,
      });
    }

    return NextResponse.json(
      {
        success: true,
        data: {
          profile: {
            name: memberProfile.name,
            memberCode: memberProfile.memberCode,
            phone: memberProfile.phone,
            email: memberEmail,
            status: memberProfile.status,
          },
          stats: {
            monthlyAttendance,
            totalAttendance: attendances.length,
            daysInMonth,
          },
          weeklyTrend: weeklyData,
        },
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("Dashboard API Error:", error);
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}