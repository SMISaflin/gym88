
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import * as bcrypt from "bcryptjs";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = String(body.email || "").trim().toLowerCase();
    const password = body.password;

    // Validasi input
    if (!email || !password) {
      return NextResponse.json(
        {
          success: false,
          message: "Email dan password wajib diisi.",
        },
        { status: 400 }
      );
    }

    // Cari pengguna
    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        profile: true,
      },
    });

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          message: "Email tidak terdaftar dalam sistem.",
        },
        { status: 401 }
      );
    }

    // Verifikasi password
    const isPasswordValid = await bcrypt.compare(
      password,
      user.password
    );

    if (!isPasswordValid) {
      return NextResponse.json(
        {
          success: false,
          message: "Password yang Anda masukkan salah.",
        },
        { status: 401 }
      );
    }

    // Tentukan redirect berdasarkan role
    let redirectUrl = "/member/dashboard";

    if (user.role === "ADMIN") {
      redirectUrl = "/admin/dashboard";
    } else if (user.role === "TRAINER") {
      redirectUrl = "/trainer/dashboard";
    }

    // Buat response
    const response = NextResponse.json(
      {
        success: true,
        message: "Login berhasil!",
        data: {
          userId: user.id,
          email: user.email,
          role: user.role,
          name: user.profile?.name || "Pengguna Gym 88",
          memberCode: user.profile?.memberCode || null,
          redirectUrl,
        },
      },
      { status: 200 }
    );

    // Simpan cookie identitas agar API lain dapat membacanya
    const cookieOptions = {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax" as const,
      path: "/",
      maxAge: 60 * 60 * 24,
    };

    response.cookies.set("token", user.id, cookieOptions);
    response.cookies.set("gym88_user_id", user.id, cookieOptions);
    response.cookies.set("gym88_user_email", user.email, cookieOptions);

    return response;
  } catch (error) {
    console.error("Kesalahan API Auth Login:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Terjadi kesalahan internal pada server.",
      },
      { status: 500 }
    );
  }
}
