import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import bcrypt from "bcryptjs";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { username, password, role } = body;

    // Validation
    if (!username || !password || !role) {
      return NextResponse.json(
        { error: "Username, password, and role are required" },
        { status: 400 }
      );
    }

    // Validate role
    const validRoles = ["admin", "teacher", "student", "parent"];
    if (!validRoles.includes(role)) {
      return NextResponse.json(
        { error: "Invalid role" },
        { status: 400 }
      );
    }

    // Find user in the database based on role
    let user;
    switch (role) {
      case "admin":
        user = await prisma.admin.findUnique({
          where: { username },
        });
        break;
      case "teacher":
        user = await prisma.teacher.findUnique({
          where: { username },
        });
        break;
      case "student":
        user = await prisma.student.findUnique({
          where: { username },
        });
        break;
      case "parent":
        user = await prisma.parent.findUnique({
          where: { username },
        });
        break;
      default:
        return NextResponse.json(
          { error: "Invalid role" },
          { status: 400 }
        );
    }

    // Check if user exists
    if (!user) {
      return NextResponse.json(
        { error: "User not found" },
        { status: 404 }
      );
    }

    // Compare passwords using bcrypt
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return NextResponse.json(
        { error: "Invalid password" },
        { status: 401 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: "Login successful",
        userId: user.id,
        role,
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("Login error:", error);
    return NextResponse.json(
      { error: "Login failed. Please try again." },
      { status: 500 }
    );
  }
}