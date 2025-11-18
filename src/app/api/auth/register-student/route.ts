import { NextResponse } from "next/server";
import { auth, clerkClient } from "@clerk/nextjs/server";
import prisma from "@/lib/prisma";
import bcrypt from "bcryptjs";
import crypto from "crypto";

export async function POST(request: Request) {
  try {
    // Verify admin authentication
    const { userId, sessionClaims } = auth();
    const role = (sessionClaims?.metadata as { role?: string })?.role;

    if (!userId || role !== "admin") {
      return NextResponse.json(
        { error: "Unauthorized. Only admins can create students." },
        { status: 403 }
      );
    }

    const data = await request.json();

    // Validation
    if (!data.username || !data.name || !data.surname || !data.gradeId || !data.classId) {
      return NextResponse.json(
        { error: "Username, name, surname, grade, and class are required" },
        { status: 400 }
      );
    }

    // Use the provided password or a strong random default if none provided
    const passwordToUse = data.password || (crypto.randomBytes(16).toString("base64url") + "Aa1!");

    // Hash the password
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(passwordToUse, saltRounds);

    // Create user in Clerk
    const clerkUser = await clerkClient.users.createUser({
      username: data.username,
      password: passwordToUse,
      firstName: data.name,
      lastName: data.surname,
      ...(data.email && { emailAddress: [data.email] }),
      publicMetadata: { role: "student" },
    });

    // Prepare student data for database creation
    const studentData: any = {
      id: clerkUser.id,
      username: data.username,
      password: hashedPassword,
      name: data.name,
      surname: data.surname,
      gradeId: parseInt(data.gradeId),
      classId: parseInt(data.classId),
    };

    // Add optional fields if provided
    if (data.email) studentData.email = data.email;
    if (data.phone) studentData.phone = data.phone;
    if (data.address) studentData.address = data.address;
    if (data.img) studentData.img = data.img;
    if (data.bloodType) studentData.bloodType = data.bloodType;
    if (data.sex) studentData.sex = data.sex;
    if (data.birthday) studentData.birthday = new Date(data.birthday);
    if (data.parentId) studentData.parentId = data.parentId;

    // Create student in database
    await prisma.student.create({
      data: studentData,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Student created successfully",
        userId: clerkUser.id,
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("Student creation error:", error);

    if (error.errors) {
      const clerkError = error.errors[0];
      return NextResponse.json(
        { error: clerkError.message || "Failed to create student" },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: "Failed to create student. Please try again." },
      { status: 500 }
    );
  }
}