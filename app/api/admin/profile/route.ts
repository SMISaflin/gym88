
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const email = searchParams.get("email") || "admin@gym88.com";

    let user = await prisma.user.findUnique({
      where: { email },
      include: { profile: true },
    });

    if (!user) {
      const count = await prisma.memberProfile.count();
      const newCode = `ADM-${String(count + 1).padStart(3, "0")}`;

      user = await prisma.user.create({
        data: {
          email,
          password: crypto.randomUUID(),
          role: "ADMIN",
          profile: {
            create: {
              name: "Administrator Gym 88",
              phone: "081234567890",
              memberCode: newCode,
              gender: "MALE",
              address: "Jl. Utama Gym 88 No. 88, Makassar",
              status: "ACTIVE",
            },
          },
        },
        include: { profile: true },
      });
    }

    let profileData = user.profile;

    if (!profileData) {
      const count = await prisma.memberProfile.count();
      const newCode = `ADM-${String(count + 1).padStart(3, "0")}`;

      profileData = await prisma.memberProfile.create({
        data: {
          userId: user.id,
          name: "Administrator Gym 88",
          phone: "081234567890",
          memberCode: newCode,
          gender: "MALE",
          address: "Jl. Utama Gym 88 No. 88, Makassar",
          status: "ACTIVE",
        },
      });
    }

    return NextResponse.json({
      success: true,
      data: {
        id: user.id,
        email: user.email,
        role: user.role,
        name: profileData.name,
        phone: profileData.phone,
        address: profileData.address || "",
        gender: profileData.gender || "MALE",
        image: user.image,
      },
    });
  } catch (error) {
    console.error("API Profile GET Error:", error);

    return NextResponse.json(
      { success: false, message: "Gagal mengambil data profil." },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json();

    const { userId, name, phone, gender, address } = body;

    if (!userId) {
      return NextResponse.json(
        { success: false, message: "User ID tidak valid." },
        { status: 400 }
      );
    }

    const targetUser = await prisma.user.findUnique({
      where: { id: userId },
      include: { profile: true },
    });

    if (!targetUser) {
      return NextResponse.json(
        { success: false, message: "Data user tidak ditemukan." },
        { status: 404 }
      );
    }

    if (targetUser.profile) {
      await prisma.memberProfile.update({
        where: { userId },
        data: {
          name: name?.trim() || "Administrator Gym 88",
          phone: phone?.trim() || "-",
          address: address?.trim() || null,
          gender: gender === "FEMALE" ? "FEMALE" : "MALE",
        },
      });
    } else {
      const count = await prisma.memberProfile.count();
      const newCode = `ADM-${String(count + 1).padStart(3, "0")}`;

      await prisma.memberProfile.create({
        data: {
          userId,
          name: name?.trim() || "Administrator Gym 88",
          phone: phone?.trim() || "-",
          address: address?.trim() || null,
          memberCode: newCode,
          gender: gender === "FEMALE" ? "FEMALE" : "MALE",
          status: "ACTIVE",
        },
      });
    }

    const updatedUser = await prisma.user.findUnique({
      where: { id: userId },
      include: { profile: true },
    });

    return NextResponse.json({
      success: true,
      message: "Profil berhasil diperbarui.",
      data: {
        id: updatedUser?.id,
        email: updatedUser?.email,
        role: updatedUser?.role,
        image: updatedUser?.image,
        name: updatedUser?.profile?.name,
        phone: updatedUser?.profile?.phone,
        address: updatedUser?.profile?.address || "",
        gender: updatedUser?.profile?.gender,
      },
    });
  } catch (error) {
    console.error("API Profile PUT Error:", error);

    return NextResponse.json(
      { success: false, message: "Gagal menyimpan perubahan profil." },
      { status: 500 }
    );
  }
}
