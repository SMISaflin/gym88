// app/api/member/membership/extend/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      memberProfileId,
      packageId,
      duration,
      paymentMethod,
      amount,
    } = body;

    if (!memberProfileId || !packageId || !amount) {
      return NextResponse.json(
        { success: false, message: "Data perpanjangan tidak lengkap!" },
        { status: 400 }
      );
    }

    // Mapping paymentMethod dari Midtrans agar sesuai Enum Prisma (QRIS, TRANSFER, CASHIER)
    let mappedPaymentMethod: "QRIS" | "TRANSFER" | "CASHIER" = "QRIS";
    const rawMethod = (paymentMethod || "").toLowerCase();
    if (rawMethod.includes("qris")) {
      mappedPaymentMethod = "QRIS";
    } else if (
      rawMethod.includes("transfer") ||
      rawMethod.includes("bca") ||
      rawMethod.includes("bni") ||
      rawMethod.includes("bri") ||
      rawMethod.includes("mandiri") ||
      rawMethod.includes("bank") ||
      rawMethod.includes("va")
    ) {
      mappedPaymentMethod = "TRANSFER";
    } else {
      mappedPaymentMethod = "CASHIER";
    }

    const result = await prisma.$transaction(async (tx) => {
      // 1. Ambil profil member beserta membership terakhir
      const profile = await tx.memberProfile.findUnique({
        where: { id: memberProfileId },
        include: {
          user: true,
          memberships: {
            orderBy: { endDate: "desc" },
          },
        },
      });

      if (!profile) {
        throw new Error("Profil member tidak ditemukan.");
      }

      // 2. Ambil data paket untuk menghitung durasi hari
      const pkg = await tx.package.findUnique({ where: { id: packageId } });
      if (!pkg) {
        throw new Error("Paket membership tidak ditemukan.");
      }

      const days = pkg.durationDays * (duration || 1);
      const now = new Date();
      const latestMembership = profile.memberships[0];

      // Jika masa aktif masih berlaku, lanjutkan dari endDate terakhir; jika tidak, mulai hari ini
      const startDate =
        latestMembership && new Date(latestMembership.endDate) > now
          ? new Date(latestMembership.endDate)
          : now;

      const endDate = new Date(startDate);
      endDate.setDate(endDate.getDate() + days);

      // 3. Nonaktifkan record membership lama agar hanya 1 yang berstatus ACTIVE
      if (profile.memberships.length > 0) {
        await tx.membership.updateMany({
          where: { memberProfileId: profile.id },
          data: { status: "INACTIVE" },
        });
      }

      // 4. Buat record Membership baru
      const membership = await tx.membership.create({
        data: {
          memberProfileId: profile.id,
          packageId: pkg.id,
          startDate,
          endDate,
          status: "ACTIVE",
        },
        include: {
          package: true,
        },
      });

      // 5. Pastikan status MemberProfile ACTIVE
      const updatedProfile = await tx.memberProfile.update({
        where: { id: profile.id },
        data: { status: "ACTIVE" },
      });

      // 6. Catat Transaction yang terikat ke User dan Membership baru
      const invoiceNumber = `INV-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${Math.floor(
        100 + Math.random() * 900
      )}`;

      const transaction = await tx.transaction.create({
        data: {
          invoiceNumber,
          userId: profile.userId,
          membershipId: membership.id,
          amount: parseFloat(amount),
          paymentMethod: mappedPaymentMethod,
          paymentStatus: "SUCCESS",
          paidAt: new Date(),
        },
      });

      return { profile: updatedProfile, membership, transaction };
    });

    return NextResponse.json(
      {
        success: true,
        message: "Perpanjangan masa aktif dan transaksi berhasil dicatat di database.",
        data: result,
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("Extend Membership API Error:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Gagal memperpanjang masa aktif." },
      { status: 500 }
    );
  }
}