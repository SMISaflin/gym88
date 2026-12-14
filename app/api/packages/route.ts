import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const packages = await prisma.package.findMany({
      where: { isActive: true },
      orderBy: [{ type: "asc" }, { price: "asc" }],
    });

    return NextResponse.json(
      {
        success: true,
        data: packages.map((pkg) => ({
          id: pkg.id,
          title: pkg.title,
          slug: pkg.slug,
          type: pkg.type,
          price: Number(pkg.price),
          durationDays: pkg.durationDays,
          description: pkg.description,
          isPopular: pkg.isPopular,
        })),
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("Packages API Error:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Gagal memuat paket." },
      { status: 500 }
    );
  }
}