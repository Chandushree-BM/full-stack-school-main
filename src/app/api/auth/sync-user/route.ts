import { clerkClient } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const { username, password } = await req.json();

    if (!username || !password) {
      return NextResponse.json({
        success: false,
        error: "Username and password are required"
      }, { status: 400 });
    }

    // First check if user exists in our database
    const [teacher, student, parent, admin] = await Promise.all([
      prisma.teacher.findFirst({
        where: { username }
      }),
      prisma.student.findFirst({
        where: { username }
      }),
      prisma.parent.findFirst({
        where: { username }
      }),
      prisma.admin.findFirst({
        where: { username }
      })
    ]);

    if (!teacher && !student && !parent && !admin) {
      return NextResponse.json({
        success: false,
        error: "User not found"
      }, { status: 404 });
    }

    let role = 'student';
    let email = `${username}@school.com`;
    let name = '';
    let id = '';

    // Determine user type and get user details
    if (teacher) {
      role = 'teacher';
      email = teacher.email || email;
      name = teacher.name;
      id = teacher.id;
      if (teacher.id !== teacher.username) { // Teacher already synced
        return NextResponse.json({
          success: true,
          message: "User already synced with Clerk"
        });
      }
    } else if (student) {
      role = 'student';
      email = student.email || email;
      name = student.name;
      id = student.id;
      if (student.id !== student.username) { // Student already synced
        return NextResponse.json({
          success: true,
          message: "User already synced with Clerk"
        });
      }
    } else if (parent) {
      role = 'parent';
      email = parent.email || email;
      name = parent.name;
      id = parent.id;
      if (parent.id !== parent.username) { // Parent already synced
        return NextResponse.json({
          success: true,
          message: "User already synced with Clerk"
        });
      }
    } else if (admin) {
      role = 'admin';
      name = 'Admin';
      id = admin.id;
      if (admin.id !== admin.username) { // Admin already synced
        return NextResponse.json({
          success: true,
          message: "User already synced with Clerk"
        });
      }
    }

    // Create user in Clerk
    const clerkUser = await clerkClient.users.createUser({
      username,
      password,
      emailAddress: [email],
      firstName: name.split(' ')[0],
      lastName: name.split(' ').slice(1).join(' ') || '',
      publicMetadata: {
        role,
        dbId: id
      }
    });

    // Update database with the Clerk ID
    if (teacher) {
      await prisma.teacher.update({
        where: { id: teacher.id },
        data: { id: clerkUser.id }
      });
    } else if (student) {
      await prisma.student.update({
        where: { id: student.id },
        data: { id: clerkUser.id }
      });
    } else if (parent) {
      await prisma.parent.update({
        where: { id: parent.id },
        data: { id: clerkUser.id }
      });
    } else if (admin) {
      await prisma.admin.update({
        where: { id: admin.id },
        data: { id: clerkUser.id }
      });
    }

    return NextResponse.json({
      success: true,
      message: "User synced with Clerk successfully"
    });

  } catch (error: any) {
    console.error("Error syncing user with Clerk:", error);
    return NextResponse.json({
      success: false,
      error: error.message || "Failed to sync user with Clerk"
    }, { status: 500 });
  }
}