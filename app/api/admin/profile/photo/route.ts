
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  mkdir,
  writeFile,
  unlink,
} from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";

const MAX_SIZE = 2 * 1024 * 1024;

const allowedTypes: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

export async function POST(request: Request) {
  let uploadedFilePath: string | null = null;

  try {
    const formData = await request.formData();

    const userId = formData.get("userId");
    const photo = formData.get("photo");

    // Validasi user
    if (typeof userId !== "string" || !userId.trim()) {
      return NextResponse.json(
        {
          success: false,
          message: "User ID tidak valid.",
        },
        { status: 400 }
      );
    }

    // Validasi file
    if (!(photo instanceof File)) {
      return NextResponse.json(
        {
          success: false,
          message: "File foto belum dipilih.",
        },
        { status: 400 }
      );
    }

    const extension = allowedTypes[photo.type];

    if (!extension) {
      return NextResponse.json(
        {
          success: false,
          message: "Format foto harus JPG, PNG, atau WEBP.",
        },
        { status: 400 }
      );
    }

    if (photo.size === 0 || photo.size > MAX_SIZE) {
      return NextResponse.json(
        {
          success: false,
          message: "Ukuran foto maksimal 2 MB.",
        },
        { status: 400 }
      );
    }

    // Pastikan user tersedia
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        image: true,
      },
    });

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          message: "User tidak ditemukan.",
        },
        { status: 404 }
      );
    }

    // Folder penyimpanan
    const uploadDir = path.join(
      process.cwd(),
      "public",
      "uploads",
      "profiles"
    );

    await mkdir(uploadDir, { recursive: true });

    // Nama file unik
    const fileName = `admin-${randomUUID()}${extension}`;

    uploadedFilePath = path.join(uploadDir, fileName);

    // Simpan file
    const bytes = await photo.arrayBuffer();

    await writeFile(
      uploadedFilePath,
      Buffer.from(bytes)
    );

    // URL publik gambar
    const imageUrl = `/uploads/profiles/${fileName}`;

    // Simpan URL gambar ke database
    await prisma.user.update({
      where: { id: userId },
      data: {
        image: imageUrl,
      },
    });

    // Hapus foto lama jika berada di folder upload profil
    if (user.image) {
      const oldFileName = path.basename(user.image);
      const oldFilePath = path.join(uploadDir, oldFileName);

      const isManagedUpload =
        user.image.startsWith("/uploads/profiles/") &&
        oldFilePath.startsWith(uploadDir + path.sep);

      if (isManagedUpload && oldFileName !== fileName) {
        try {
          await unlink(oldFilePath);
        } catch {
          // Abaikan jika file lama sudah tidak tersedia
        }
      }
    }

    return NextResponse.json({
      success: true,
      message: "Foto profil berhasil diperbarui.",
      data: {
        image: imageUrl,
      },
    });
  } catch (error) {
    console.error("Upload Profile Photo Error:", error);

    // Bersihkan file baru jika proses database gagal
    if (uploadedFilePath) {
      try {
        await unlink(uploadedFilePath);
      } catch {
        // File mungkin belum berhasil dibuat
      }
    }

    return NextResponse.json(
      {
        success: false,
        message: "Gagal mengunggah foto profil.",
      },
      { status: 500 }
    );
  }
}
