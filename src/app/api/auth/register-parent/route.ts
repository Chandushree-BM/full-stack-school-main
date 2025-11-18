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
        { error: "Unauthorized. Only admins can create parents." },
        { status: 403 }
      );
    }

    const data = await request.json();

    // Validation
    if (!data.username || !data.name || !data.surname) {
      return NextResponse.json(
        { error: "Username, name, and surname are required" },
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
      publicMetadata: { role: "parent" },
    });

    // Prepare parent data for database creation
    const parentData: any = {
      id: clerkUser.id,
      username: data.username,
      password: hashedPassword,
      name: data.name,
      surname: data.surname,
      address: data.address || "",
    };

    // Add optional fields if provided
    if (data.email) parentData.email = data.email;
    if (data.phone) parentData.phone = data.phone;
    if (data.address) parentData.address = data.address;

    // Create parent in database
    await prisma.parent.create({
      data: parentData,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Parent created successfully",
        userId: clerkUser.id,
        ...(data.password ? {} : { tempPassword: passwordToUse }),
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("Parent creation error:", error);

    if (error.errors) {
      const clerkError = error.errors[0];
      return NextResponse.json(
        { error: clerkError.message || "Failed to create parent" },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: "Failed to create parent. Please try again." },
      { status: 500 }
    );
  }
}