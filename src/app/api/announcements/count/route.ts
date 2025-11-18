import { auth } from "@clerk/nextjs/server";
import prisma from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const { userId, sessionClaims } = auth();
    const role = (sessionClaims?.metadata as { role?: string })?.role;

    if (!userId) {
      return NextResponse.json({ count: 0 });
    }

    // Build query based on role
    const query: any = {};

    // Role-based filtering
    const roleConditions = {
      teacher: { lessons: { some: { teacherId: userId } } },
      student: { students: { some: { id: userId } } },
      parent: { students: { some: { parentId: userId } } },
    };

    // Filter announcements based on role
    query.OR = [
      { classId: null }, // General announcements for everyone
      {
        class: roleConditions[role as keyof typeof roleConditions] || {},
      },
    ];

    // Only count recent announcements (last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    query.date = {
      gte: sevenDaysAgo,
    };

    const count = await prisma.announcement.count({
      where: query,
    });

    return NextResponse.json({ count });
  } catch (error) {
    console.error("Error fetching announcement count:", error);
    return NextResponse.json({ count: 0 }, { status: 500 });
  }
}
