// lib/session-user.ts
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";

export async function getAuthenticatedUser(request?: Request) {
  const cookieStore = await cookies();

  let userId =
    cookieStore.get("gym88_user_id")?.value ||
    cookieStore.get("userId")?.value ||
    cookieStore.get("user_id")?.value ||
    "";

  let email =
    cookieStore.get("gym88_user_email")?.value ||
    cookieStore.get("user_email")?.value ||
    cookieStore.get("email")?.value ||
    "";

  if (request) {
    const headerUserId = request.headers.get("x-user-id");
    const headerEmail = request.headers.get("x-user-email");
    if (!userId && headerUserId) userId = headerUserId;
    if (!email && headerEmail) email = headerEmail;
  }

  if (userId) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        profile: {
          include: {
            memberships: {
              include: { package: true },
              orderBy: { endDate: "desc" },
            },
            attendances: {
              orderBy: { checkInTime: "desc" },
            },
          },
        },
      },
    });
    if (user) return user;
  }

  if (email) {
    const decodedEmail = decodeURIComponent(email).trim().toLowerCase();
    const user = await prisma.user.findUnique({
      where: { email: decodedEmail },
      include: {
        profile: {
          include: {
            memberships: {
              include: { package: true },
              orderBy: { endDate: "desc" },
            },
            attendances: {
              orderBy: { checkInTime: "desc" },
            },
          },
        },
      },
    });
    if (user) return user;
  }

  return null;
}