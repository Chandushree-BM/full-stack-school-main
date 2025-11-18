import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import prisma from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    // Check if requester is admin
    const { sessionClaims } = auth();
    const userRole = (sessionClaims?.metadata as { role?: string })?.role;
    
    if (userRole !== 'admin') {
      return NextResponse.json({
        success: false,
        error: "Unauthorized"
      }, { status: 403 });
    }

    // Get search params
    const { searchParams } = new URL(request.url);
    const username = searchParams.get('username');

    if (!username) {
      return NextResponse.json({
        success: false,
        error: "Username is required"
      }, { status: 400 });
    }

    // Search in all user types
    const student = await prisma.student.findUnique({
      where: { username }
    });

    const teacher = await prisma.teacher.findUnique({
      where: { username }
    });

    const parent = await prisma.parent.findUnique({
      where: { username }
    });

    const admin = await prisma.admin.findUnique({
      where: { username }
    });

    return NextResponse.json({
      success: true,
      data: {
        student,
        teacher,
        parent,
        admin,
        foundIn: student ? 'student' : 
                teacher ? 'teacher' : 
                parent ? 'parent' : 
                admin ? 'admin' : null
      }
    });

  } catch (error) {
    console.error('Error searching user:', error);
    return NextResponse.json({
      success: false,
      error: "Failed to search user"
    }, { status: 500 });
  }
}