import { auth, clerkClient } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    // Check if the requester is an admin
    const { sessionClaims } = auth();
    const userRole = (sessionClaims?.metadata as { role?: string })?.role;
    
    if (userRole !== 'admin') {
      return NextResponse.json({
        success: false,
        error: "Unauthorized. Only admins can create teacher accounts."
      }, { status: 403 });
    }

    const data = await req.json();
    const { 
      username, 
      password,
      email,
      name,
      surname,
      phone,
      address,
      bloodType,
      sex,
      birthday,
      subjects
    } = data;

    // Validate required fields
    if (!username || !password || !email || !name) {
      return NextResponse.json({
        success: false,
        error: "Missing required fields"
      }, { status: 400 });
    }

    // 1. Create user in Clerk
    const clerkUser = await clerkClient.users.createUser({
      username,
      password,
      emailAddress: [email],
      firstName: name.split(' ')[0],
      lastName: name.split(' ').slice(1).join(' ') || '',
      publicMetadata: {
        role: 'teacher'
      }
    });

    // 2. Create teacher record in database
    const teacher = await prisma.teacher.create({
      data: {
        id: clerkUser.id,
        username,
        password: data.password,
        name,
        surname: data.surname || '',
        email,
        phone: phone || null,
        address: address || '',
        bloodType: data.bloodType || 'Unknown',
        sex: data.sex || 'OTHER',
        birthday: new Date(data.birthday || Date.now()),
        clerkId: clerkUser.id,
        subjects: {
          connect: data.subjects?.map((subjectId: number) => ({ id: subjectId })) || []
        }
      }
    });

    return NextResponse.json({
      success: true,
      message: "Teacher account created successfully",
      teacherId: teacher.id,
      clerkId: clerkUser.id
    });

  } catch (error: any) {
    console.error("Error creating teacher account:", error);
    
    // Handle specific error cases
    if (error.code === 'P2002') {
      return NextResponse.json({
        success: false,
        error: "A teacher with this information already exists"
      }, { status: 400 });
    }

    return NextResponse.json({
      success: false,
      error: error.message || "Failed to create teacher account"
    }, { status: 500 });
  }
}