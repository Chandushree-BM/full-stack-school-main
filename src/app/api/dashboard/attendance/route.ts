import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const attendance = await prisma.attendance.findMany({
      take: 100,
      include: {
        student: true,
        lesson: true,
      },
    });

    // Calculate attendance statistics
    interface DayStats {
      present: number;
      absent: number;
      late: number;
    }
    
    const attendanceByDay = attendance.reduce<Record<string, DayStats>>((acc, curr) => {
      const day = curr.date.toISOString().split('T')[0];
      if (!acc[day]) {
        acc[day] = { present: 0, absent: 0, late: 0 };
      }
      
      if (curr.present) acc[day].present += 1;
      else acc[day].absent += 1;
      
      return acc;
    }, {});

    return NextResponse.json({
      attendance,
      attendanceByDay
    });
  } catch (error) {
    console.error("Error fetching attendance:", error);
    return NextResponse.json(
      { error: "Failed to fetch attendance data" },
      { status: 500 }
    );
  }
}
