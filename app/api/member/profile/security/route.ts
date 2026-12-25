
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";

export async function PUT(request: Request) {
  try {
    // Ambil identitas dari cookie session
    const cookieStore = await cookies();

    const userId =
      cookieStore.get("gym88_user_id")?.value ||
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

    const body = await request.json();

    const {
      currentPassword,
      newPassword,
      confirmPassword,
    } = body;

    // Validasi input
    if (!currentPassword || !newPassword || !confirmPassword) {
      return NextResponse.json(
        {
          success: false,
          message: "Semua kolom password wajib diisi.",
        },
        { status: 400 }
      );
    }

    if (newPassword.length < 8) {
      return NextResponse.json(
        {
          success: false,
          message: "Password baru minimal 8 karakter.",
        },
        { status: 400 }
      );
    }

    if (newPassword.length > 72) {
      return NextResponse.json(
        {
          success: false,
          message: "Password baru maksimal 72 karakter.",
        },
        { status: 400 }
      );
    }

    if (newPassword !== confirmPassword) {
      return NextResponse.json(
        {
          success: false,
          message: "Konfirmasi password baru tidak cocok.",
        },
        { status: 400 }
      );
    }

    if (currentPassword === newPassword) {
      return NextResponse.json(
        {
          success: false,
          message: "Password baru harus berbeda dari password saat ini.",
        },
        { status: 400 }
      );
    }

    // Cari akun berdasarkan session
    const user = await prisma.user.findUnique({
      where: {
        id: userId,
      },
      select: {
        id: true,
        password: true,
        role: true,
      },
    });

    if (!user || user.role !== "MEMBER") {
      return NextResponse.json(
        {
          success: false,
          message: "Akun member tidak ditemukan.",
        },
        { status: 404 }
      );
    }

    // Verifikasi password lama
    const isPasswordValid = await bcrypt.compare(
      currentPassword,
      user.password
    );

    if (!isPasswordValid) {
      return NextResponse.json(
        {
          success: false,
          message: "Password saat ini yang Anda masukkan salah.",
        },
        { status: 400 }
      );
    }

    // Hash password baru
    const hashedPassword = await bcrypt.hash(newPassword, 12);

    // Simpan password baru ke database
    await prisma.user.update({
      where: {
        id: user.id,
      },
      data: {
        password: hashedPassword,
      },
    });

    return NextResponse.json(
      {
        success: true,
        message: "Password berhasil diperbarui.",
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Update Member Password Error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Terjadi kesalahan saat memperbarui password.",
      },
      { status: 500 }
    );
  }
}
