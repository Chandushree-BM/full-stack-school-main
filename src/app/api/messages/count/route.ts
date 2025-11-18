import { auth } from "@clerk/nextjs/server";
import prisma from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const { userId, sessionClaims } = auth();
    const role = (sessionClaims?.metadata as { role?: string })?.role;

    if (!userId || !role) {
      return NextResponse.json({ count: 0 });
    }

    const count = await (prisma as any).message.count({
      where: {
        recipientId: userId,
        recipientRole: role,
        read: false,
      },
    });

    return NextResponse.json({ count });
  } catch (error) {
    console.error("Error fetching message count:", error);
    return NextResponse.json({ count: 0 }, { status: 500 });
  }
}
