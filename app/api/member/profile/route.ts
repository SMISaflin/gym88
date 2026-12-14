// app/api/member/profile/route.ts
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";

const includeOptions = {
  user: true,
  memberships: {
    include: {
      package: true,
    },
    orderBy: {
      endDate: "desc" as const,
    },
  },
};

async function getSessionIdentity(request: Request) {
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
      include: { profile: { include: includeOptions } },
    });
    if (userById) return userById;
  }

  if (email) {
    const normalizedEmail = decodeURIComponent(email).trim().toLowerCase();
    const userByEmail = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      include: { profile: { include: includeOptions } },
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

    const sessionUser = await getSessionIdentity(request);

    if (!memberCode && !email && !sessionUser) {
      return NextResponse.json(
        { success: false, message: "Belum terdaftar sebagai member." },
        { status: 404 }
      );
    }

    // Jika ada sesi aktif, cegah akses ke email atau memberCode milik akun lain
    if (sessionUser && sessionUser.role !== "ADMIN") {
      if (email && email !== sessionUser.email.toLowerCase()) {
        return NextResponse.json(
          { success: false, message: "Akses ditolak: profil milik akun lain." },
          { status: 403 }
        );
      }

      if (
        memberCode &&
        sessionUser.profile?.memberCode &&
        memberCode !== sessionUser.profile.memberCode
      ) {
        return NextResponse.json(
          { success: false, message: "Akses ditolak: profil milik akun lain." },
          { status: 403 }
        );
      }
    }

    let memberProfile = null;
    let resolvedEmail = sessionUser?.email || email || "-";
    let resolvedUserId = sessionUser?.id || "";

    if (sessionUser && sessionUser.role !== "ADMIN") {
      memberProfile = sessionUser.profile || null;
      resolvedEmail = sessionUser.email;
      resolvedUserId = sessionUser.id;
    } else if (email) {
      const user = await prisma.user.findUnique({
        where: { email },
        include: {
          profile: {
            include: includeOptions,
          },
        },
      });

      if (user && user.role !== "ADMIN") {
        memberProfile = user.profile || null;
        resolvedEmail = user.email;
        resolvedUserId = user.id;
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
        include: includeOptions,
      });

      if (memberProfile) {
        resolvedEmail = memberProfile.user?.email || "-";
        resolvedUserId = memberProfile.userId;
      }
    }

    if (!memberProfile) {
      return NextResponse.json(
        { success: false, message: "Profil member tidak ditemukan di database." },
        { status: 404 }
      );
    }

    // Ambil membership terbaru untuk menentukan status & masa aktif
    const latestMembership = memberProfile.memberships?.[0] || null;
    const now = new Date();
    const endDateObj = latestMembership ? new Date(latestMembership.endDate) : null;

    const isMembershipValid =
      Boolean(latestMembership) &&
      latestMembership?.status === "ACTIVE" &&
      endDateObj !== null &&
      endDateObj >= now;

    const remainingDays = endDateObj
      ? Math.max(0, Math.ceil((endDateObj.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)))
      : 0;

    const formattedData = {
      id: memberProfile.id,
      userId: resolvedUserId || memberProfile.userId,
      name: memberProfile.name || "",
      memberCode: memberProfile.memberCode || "-",
      phone: memberProfile.phone || "-",
      email: resolvedEmail,
      gender: memberProfile.gender === "FEMALE" ? "Perempuan" : "Laki-laki",
      joinedDate: new Date(memberProfile.joinedDate || memberProfile.createdAt).toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }),
      status: memberProfile.status === "ACTIVE" ? "AKTIF" : "TIDAK AKTIF",
      membership: latestMembership
        ? {
            id: latestMembership.id,
            packageId: latestMembership.packageId,
            packageTitle: latestMembership.package?.title || "Regular Membership",
            packageType: latestMembership.package?.type || "MONTHLY",
            startDate: new Date(latestMembership.startDate).toLocaleDateString("id-ID", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            }),
            endDate: new Date(latestMembership.endDate).toLocaleDateString("id-ID", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            }),
            rawEndDate: latestMembership.endDate,
            isActive: isMembershipValid,
            remainingDays,
          }
        : null,
    };

    return NextResponse.json(
      { success: true, data: formattedData },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("Get Profile API Error:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Gagal memuat profil member." },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const { id, name, nim, phone, email, gender } = body;

    if (!id || !name || !nim) {
      return NextResponse.json(
        { success: false, message: "ID, Nama, dan NIM/Kode Member wajib diisi!" },
        { status: 400 }
      );
    }

    const sessionUser = await getSessionIdentity(request);
    const existingProfile = await prisma.memberProfile.findUnique({
      where: { id },
    });

    if (!existingProfile) {
      return NextResponse.json(
        { success: false, message: "Profil member tidak ditemukan." },
        { status: 404 }
      );
    }

    if (sessionUser && sessionUser.role !== "ADMIN" && existingProfile.userId !== sessionUser.id) {
      return NextResponse.json(
        { success: false, message: "Akses ditolak: tidak dapat mengubah profil member lain." },
        { status: 403 }
      );
    }

    const updatedProfile = await prisma.memberProfile.update({
      where: { id },
      data: {
        name,
        memberCode: nim,
        phone,
        gender: gender === "Perempuan" ? "FEMALE" : "MALE",
      },
      include: { user: true },
    });

    if (email && updatedProfile.userId) {
      await prisma.user
        .update({
          where: { id: updatedProfile.userId },
          data: { email: email.trim().toLowerCase() },
        })
        .catch((err) => console.log("Gagal update email user:", err));
    }

    return NextResponse.json(
      {
        success: true,
        message: "Profil berhasil diperbarui ke database!",
        data: updatedProfile,
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("Update Profile API Error:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Gagal memperbarui database." },
      { status: 500 }
    );
  }
}