
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const cookieStore = await cookies();

    // Ambil ID pengguna dari cookie login
    const userId =
      cookieStore.get("gym88_user_id")?.value ||
      cookieStore.get("token")?.value ||
      cookieStore.get("userId")?.value ||
      cookieStore.get("user_id")?.value;

    if (!userId) {
      return NextResponse.json(
        {
          success: false,
          message: "Sesi login tidak ditemukan. Silakan login kembali.",
        },
        { status: 401 }
      );
    }

    // Cari pengguna dan relasi profil
    const user = await prisma.user.findUnique({
      where: {
        id: userId,
      },
      include: {
        profile: {
          include: {
            memberships: {
              include: {
                package: true,
              },
              orderBy: {
                endDate: "desc",
              },
            },
          },
        },
      },
    });

    // Validasi pengguna
    if (!user) {
      return NextResponse.json(
        {
          success: false,
          message: "Akun pengguna tidak ditemukan.",
        },
        { status: 404 }
      );
    }

    // Validasi role
    if (user.role !== "MEMBER") {
      return NextResponse.json(
        {
          success: false,
          message: "Akun ini bukan akun member.",
        },
        { status: 403 }
      );
    }

    const profile = user.profile;

    // Validasi profil
    if (!profile) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Profil member belum tersedia. Silakan selesaikan pendaftaran member.",
        },
        { status: 404 }
      );
    }

    // Ambil membership terbaru
    const latestMembership = profile.memberships?.[0] || null;

    const now = new Date();

    const membershipActive = Boolean(
      latestMembership &&
      latestMembership.status === "ACTIVE" &&
      new Date(latestMembership.endDate) >= now
    );

    // Hitung sisa masa aktif
    const remainingDays = latestMembership
      ? Math.max(
          0,
          Math.ceil(
            (new Date(latestMembership.endDate).getTime() -
              now.getTime()) /
              (1000 * 60 * 60 * 24)
          )
        )
      : 0;

    // Format tanggal
    const formatDate = (date: Date | string | null) => {
      if (!date) return "-";

      return new Date(date).toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      });
    };

    return NextResponse.json(
      {
        success: true,
        message: "Profil member berhasil ditemukan.",
        data: {
          id: profile.id,
          userId: user.id,
          name: profile.name || "",
          memberCode: profile.memberCode || "",
          nim: profile.memberCode
            ? profile.memberCode.replace(/^GYM88-/i, "")
            : "",
          phone: profile.phone || "",
          email: user.email || "",
          gender: profile.gender || "MALE",
          joinedDate: formatDate(profile.joinedDate),
          status: membershipActive ? "AKTIF" : "TIDAK AKTIF",

          membership: latestMembership
            ? {
                id: latestMembership.id,
                packageId: latestMembership.packageId,
                packageTitle:
                  latestMembership.package?.title || "Membership",
                packageType:
                  latestMembership.package?.type || "MONTHLY",
                startDate: formatDate(latestMembership.startDate),
                endDate: formatDate(latestMembership.endDate),
                isActive: membershipActive,
                remainingDays,
              }
            : null,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("GET MEMBER PROFILE ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Terjadi kesalahan saat mengambil profil member.",
      },
      { status: 500 }
    );
  }
}
