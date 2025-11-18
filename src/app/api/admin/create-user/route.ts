import { auth, clerkClient } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import bcrypt from "bcryptjs";
import crypto from "crypto";

type UserSex = 'MALE' | 'FEMALE' | 'OTHER';

// Type for the request body
type CreateUserRequest = {
  username: string;
  password: string;
  email: string;
  name: string;
  userType: 'teacher' | 'student' | 'parent';
  // Common fields
  phone?: string;
  address?: string;
  // Teacher specific fields
  subject?: string;
  // Student specific fields
  grade?: string;
  section?: string;
  // Parent specific fields
  studentId?: string;
};

export async function POST(req: Request) {
  try {
    // Check if the requester is an admin
    const { sessionClaims } = auth();
    const userRole = (sessionClaims?.metadata as { role?: string })?.role;
    
    if (userRole !== 'admin') {
      return NextResponse.json({
        success: false,
        error: "Unauthorized. Only admins can create user accounts."
      }, { status: 403 });
    }

    const data: CreateUserRequest = await req.json();
    const { 
      username, 
      password,
      email,
      name,
      userType,
      phone,
      address,
      subject,
      grade,
      section,
      studentId
    } = data;

    // Validate required fields
    if (!username || !email || !name || !userType) {
      return NextResponse.json({
        success: false,
        error: "Missing required fields"
      }, { status: 400 });
    }

    // Validate user type specific fields
    if (userType === 'teacher' && !subject) {
      return NextResponse.json({
        success: false,
        error: "Subject is required for teachers"
      }, { status: 400 });
    }

    if (userType === 'student' && (!grade || !section)) {
      return NextResponse.json({
        success: false,
        error: "Grade and section are required for students"
      }, { status: 400 });
    }

    if (userType === 'parent' && !studentId) {
      return NextResponse.json({
        success: false,
        error: "Student ID is required for parents"
      }, { status: 400 });
    }

    // Check if user already exists in any table
    const existingStudent = await prisma.student.findUnique({ where: { username } });
    const existingTeacher = await prisma.teacher.findUnique({ where: { username } });
    const existingParent = await prisma.parent.findUnique({ where: { username } });
    const existingAdmin = await prisma.admin.findUnique({ where: { username } });

    if (existingStudent || existingTeacher || existingParent || existingAdmin) {
      return NextResponse.json({
        success: false,
        error: "Username already exists"
      }, { status: 400 });
    }

    // Use provided password or generate a strong default
    const plainPassword = password && password.length > 0 
      ? password 
      : (crypto.randomBytes(16).toString("base64url") + "Aa1!");

    // First create the Clerk user
    console.log('Creating Clerk user:', {
      username,
      email,
      userType
    });

    const clerkUser = await clerkClient.users.createUser({
      username,
      password: plainPassword,
      emailAddress: [email],
      firstName: name.split(' ')[0],
      lastName: name.split(' ').slice(1).join(' ') || '',
      publicMetadata: { role: userType },
      skipPasswordChecks: true,
      skipPasswordRequirement: true
    });

    // Then create the database record
    let dbUser;
    try {
      const hashedPassword = await bcrypt.hash(plainPassword, 10);
      switch (userType) {
        case 'teacher':
          dbUser = await prisma.teacher.create({
            data: {
              id: clerkUser.id,
              username,
              password: hashedPassword,
              name,
              surname: name.split(' ').slice(1).join(' ') || name,
              email,
              phone: phone || '',
              address: address || '',
              bloodType: "N/A",
              sex: 'MALE',
              birthday: new Date(),
              subjects: {
                connect: [{ name: subject! }]
              }
            }
          });
          break;

        case 'student':
          dbUser = await prisma.student.create({
            data: {
              id: clerkUser.id,
              username,
              password: hashedPassword,
              name,
              surname: name.split(' ').slice(1).join(' ') || name,
              email,
              phone: phone || '',
              address: address || '',
              bloodType: "N/A",
              sex: 'MALE',
              birthday: new Date(),
              grade: {
                connect: { level: parseInt(grade!) }
              },
              class: {
                connect: { name: section! }
              },
              parent: {
                connect: { id: "0" } // Temporary parent ID, should be updated later
              }
            }
          });
          break;

        case 'parent':
          dbUser = await prisma.parent.create({
            data: {
              id: clerkUser.id,
              username,
              password: hashedPassword,
              name,
              surname: name.split(' ').slice(1).join(' ') || name,
              email,
              phone: phone || '',
              address: address || '',
              students: studentId ? {
                connect: { id: studentId }
              } : undefined
            }
          });
          break;
      }

      return NextResponse.json({
        success: true,
        message: `${userType} account created successfully`,
        userId: clerkUser.id
      });

    } catch (dbError: any) {
      // If database creation fails, delete the Clerk user
      try {
        await clerkClient.users.deleteUser(clerkUser.id);
      } catch (deleteError) {
        console.error("Error deleting Clerk user after DB failure:", deleteError);
      }

      if (dbError.code === 'P2002') {
        return NextResponse.json({
          success: false,
          error: "Username or email already exists"
        }, { status: 400 });
      }
      
      console.error("Database error:", dbError);
      throw dbError;
    }

  } catch (error: any) {
    console.error("Error creating user account:", error);
    return NextResponse.json({
      success: false,
      error: error.message || "Failed to create user account"
    }, { status: 500 });
  }
}