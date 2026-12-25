// app/api/member/attendance/checkin/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { GYM_LOCATION, calculateDistanceMeters } from "@/lib/gym-location";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { memberCode, latitude, longitude } = body;

    if (!memberCode || memberCode === "GYM88-0000") {
      return NextResponse.json(
        {
          success: false,
          message:
            "Anda belum terdaftar sebagai member resmi Gym 88! Silakan daftar member terlebih dahulu.",
        },
        { status: 403 }
      );
    }

    if (
      typeof latitude !== "number" ||
      typeof longitude !== "number" ||
      Number.isNaN(latitude) ||
      Number.isNaN(longitude)
    ) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Koordinat lokasi GPS tidak valid. Aktifkan izin lokasi/Google Maps pada perangkat Anda.",
        },
        { status: 400 }
      );
    }

    // 1. Cari profil member beserta riwayat paket membership di MySQL
    const memberProfile = await prisma.memberProfile.findUnique({
      where: { memberCode },
      include: {
        user: true,
        memberships: {
          where: { status: "ACTIVE" },
          orderBy: { endDate: "desc" },
        },
      },
    });

    if (!memberProfile) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Akun Anda belum terdaftar sebagai member Gym 88! Silakan selesaikan pendaftaran member terlebih dahulu.",
        },
        { status: 404 }
      );
    }

    // 2. Validasi status keaktifan profil member
    if (memberProfile.status !== "ACTIVE") {
      return NextResponse.json(
        {
          success: false,
          message: `Status keanggotaan ${memberProfile.name} sedang tidak aktif! Silakan aktifkan paket Anda.`,
        },
        { status: 403 }
      );
    }

    // 3. Validasi paket membership aktif dan belum melewati endDate
    const now = new Date();
    const activeMembership = memberProfile.memberships.find(
      (m) => new Date(m.endDate) >= now
    );

    if (!activeMembership) {
      return NextResponse.json(
        {
          success: false,
          message: `Anda belum memiliki paket membership aktif atau masa aktif ${memberProfile.name} sudah berakhir! Silakan daftar/perpanjang paket terlebih dahulu.`,
        },
        { status: 403 }
      );
    }

    // 4. Validasi jarak lokasi terhadap Gym 88
    const distanceMeters = calculateDistanceMeters(
      latitude,
      longitude,
      GYM_LOCATION.lat,
      GYM_LOCATION.lng
    );

    if (distanceMeters > GYM_LOCATION.maxRadiusMeters) {
      return NextResponse.json(
        {
          success: false,
          message: `Lokasi Anda berada ${distanceMeters}m dari ${GYM_LOCATION.name} (maksimal radius ${GYM_LOCATION.maxRadiusMeters}m). Mendekatlah ke area gym lalu perbarui lokasi.`,
          data: {
            distanceMeters,
            maxRadiusMeters: GYM_LOCATION.maxRadiusMeters,
          },
        },
        { status: 400 }
      );
    }

    // 5. Cek apakah member sudah melakukan absensi pada hari ini
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const existingAttendance = await prisma.attendance.findFirst({
      where: {
        memberProfileId: memberProfile.id,
        date: { gte: today },
      },
    });

    if (existingAttendance) {
      const timeStr = new Date(existingAttendance.checkInTime).toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
      });
      return NextResponse.json(
        {
          success: false,
          message: `${memberProfile.name} sudah melakukan absensi hari ini pada pukul ${timeStr} WIB!`,
        },
        { status: 400 }
      );
    }

    // 6. Simpan data presensi baru ke tabel Attendance MySQL
    const checkInTimestamp = new Date();
    const newAttendance = await prisma.attendance.create({
      data: {
        memberProfileId: memberProfile.id,
        date: checkInTimestamp,
        checkInTime: checkInTimestamp,
        status: "HADIR",
        notes: `Absensi Lokasi (${distanceMeters}m) [${latitude.toFixed(6)}, ${longitude.toFixed(6)}]`,
      },
    });

    return NextResponse.json(
      {
        success: true,
        message: `Absensi Lokasi Berhasil! Selamat berlatih, ${memberProfile.name}.`,
        data: {
          memberName: memberProfile.name,
          memberCode: memberProfile.memberCode,
          checkInTime: new Date(newAttendance.checkInTime).toLocaleTimeString("id-ID", {
            hour: "2-digit",
            minute: "2-digit",
          }),
          distanceMeters,
          latitude,
          longitude,
        },
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("Check-in API Error:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Terjadi kesalahan pada server!" },
      { status: 500 }
    );
  }
}