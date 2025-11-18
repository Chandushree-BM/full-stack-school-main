import { NextResponse } from "next/server";
import { clerkClient } from "@clerk/nextjs/server";
import prisma from "@/lib/prisma";
import bcrypt from "bcryptjs";

export async function POST(request: Request) {
  let clerkUser;

  try {
    const { username, password } = await request.json();

    // Validation
    if (!username || !password) {
      return NextResponse.json(
        { error: "Username and password are required" },
        { status: 400 }
      );
    }

    if (password.length < 8) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters" },
        { status: 400 }
      );
    }

    // Check if admin already exists in database
    const existingAdmin = await prisma.admin.findUnique({
      where: { username },
    });

    if (existingAdmin) {
      return NextResponse.json(
        { error: "Username already exists" },
        { status: 400 }
      );
    }

    // Hash the password for database storage
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // Create user in Clerk first
    console.log('Creating admin in Clerk:', { username });
    
    clerkUser = await clerkClient.users.createUser({
      username,
      password,
      publicMetadata: { role: "admin" },
      skipPasswordChecks: true,
      skipPasswordRequirement: true
    });

    console.log('Created Clerk user:', { userId: clerkUser.id });

    // Create admin in database with Clerk ID
    await prisma.admin.create({
      data: {
        id: clerkUser.id,
        username,
        password: hashedPassword,
      },
    });

    console.log('Created admin in database');

    return NextResponse.json({
      success: true,
      message: "Admin user created successfully",
      userId: clerkUser.id
    }, { status: 201 });

  } catch (error: any) {
    console.error("Error creating admin:", error);

    // If there was a Clerk user created, clean it up
    if (clerkUser) {
      try {
        await clerkClient.users.deleteUser(clerkUser.id);
      } catch (deleteError) {
        console.error("Error deleting Clerk user after failure:", deleteError);
      }
    }

    return NextResponse.json({
      success: false,
      error: error.message || "Failed to create admin user"
    }, { status: 500 });
  }
}