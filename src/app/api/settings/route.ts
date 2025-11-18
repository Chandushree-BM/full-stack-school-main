import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import prisma from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    const { userId, sessionClaims } = auth();
    const role = (sessionClaims?.metadata as { role?: string })?.role;

    if (!userId) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const data = await request.json();
    const { notifications, preferences, privacy } = data;

    // For now, we'll store settings in a simple JSON format
    // In production, you might want a dedicated UserSettings table
    
    // Store in user's metadata based on role
    let updateData: any = {
      settings: {
        notifications,
        preferences,
        privacy,
        updatedAt: new Date().toISOString(),
      }
    };

    // Update settings in database based on role
    switch (role) {
      case "admin":
        await prisma.admin.update({
          where: { id: userId },
          data: updateData,
        });
        break;
      case "teacher":
        await prisma.teacher.update({
          where: { id: userId },
          data: updateData,
        });
        break;
      case "student":
        await prisma.student.update({
          where: { id: userId },
          data: updateData,
        });
        break;
      case "parent":
        await prisma.parent.update({
          where: { id: userId },
          data: updateData,
        });
        break;
      default:
        return NextResponse.json(
          { error: "Invalid role" },
          { status: 400 }
        );
    }

    return NextResponse.json({
      success: true,
      message: "Settings saved successfully",
    });
  } catch (error: any) {
    console.error("Settings save error:", error);
    return NextResponse.json(
      { error: "Failed to save settings" },
      { status: 500 }
    );
  }
}

export async function GET(request: Request) {
  try {
    const { userId, sessionClaims } = auth();
    const role = (sessionClaims?.metadata as { role?: string })?.role;

    if (!userId) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    let userData: any = null;

    // Fetch user settings based on role
    switch (role) {
      case "admin":
        userData = await prisma.admin.findUnique({
          where: { id: userId },
        });
        break;
      case "teacher":
        userData = await prisma.teacher.findUnique({
          where: { id: userId },
        });
        break;
      case "student":
        userData = await prisma.student.findUnique({
          where: { id: userId },
        });
        break;
      case "parent":
        userData = await prisma.parent.findUnique({
          where: { id: userId },
        });
        break;
    }

    const settings = (userData as any)?.settings || null;

    return NextResponse.json({
      settings,
    });
  } catch (error: any) {
    console.error("Settings fetch error:", error);
    return NextResponse.json(
      { error: "Failed to fetch settings" },
      { status: 500 }
    );
  }
}
