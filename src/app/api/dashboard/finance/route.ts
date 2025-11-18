import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    // Fetch all classes with their students
    const classes = await prisma.class.findMany({
      include: {
        students: {
          select: {
            sex: true,
          },
        },
        grade: {
          select: {
            level: true,
          },
        },
      },
      orderBy: {
        name: 'asc',
      },
    });

    // Transform data for the chart
    const classData = classes.map((classItem) => {
      const maleCount = classItem.students.filter(
        (student) => student.sex === 'MALE'
      ).length;
      const femaleCount = classItem.students.filter(
        (student) => student.sex === 'FEMALE'
      ).length;
      const totalCount = classItem.students.length;

      return {
        name: classItem.name,
        className: classItem.name,
        grade: classItem.grade.level,
        boys: maleCount,
        girls: femaleCount,
        total: totalCount,
        capacity: classItem.capacity,
        utilization: Math.round((totalCount / classItem.capacity) * 100),
      };
    });

    // Calculate summary statistics
    const totalStudents = classData.reduce((sum, cls) => sum + cls.total, 0);
    const totalBoys = classData.reduce((sum, cls) => sum + cls.boys, 0);
    const totalGirls = classData.reduce((sum, cls) => sum + cls.girls, 0);
    const totalCapacity = classData.reduce((sum, cls) => sum + cls.capacity, 0);
    const averageUtilization = Math.round(
      (totalStudents / totalCapacity) * 100
    );

    return NextResponse.json({
      classData,
      summary: {
        totalStudents,
        totalBoys,
        totalGirls,
        totalClasses: classes.length,
        totalCapacity,
        averageUtilization,
        genderRatio: totalBoys > 0 ? (totalGirls / totalBoys).toFixed(2) : '0',
      },
    });
  } catch (error) {
    console.error("Error fetching class overview data:", error);
    return NextResponse.json(
      { error: "Failed to fetch class overview data" },
      { status: 500 }
    );
  }
}
