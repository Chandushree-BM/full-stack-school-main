import { NextResponse } from "next/server";
import { auth, clerkClient } from "@clerk/nextjs/server";
import prisma from "@/lib/prisma";

export async function DELETE(request: Request) {
  try {
    const { userId, sessionClaims } = auth();
    const role = (sessionClaims?.metadata as { role?: string })?.role;

    if (!userId) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    // Delete from database first based on role
    try {
      switch (role) {
        case "admin":
          await prisma.admin.delete({
            where: { id: userId },
          });
          break;
        case "teacher":
          // Delete related data first
          await prisma.lesson.deleteMany({
            where: { teacherId: userId },
          });
          await prisma.teacher.delete({
            where: { id: userId },
          });
          break;
        case "student":
          // Delete related data first
          await prisma.result.deleteMany({
            where: { studentId: userId },
          });
          await prisma.attendance.deleteMany({
            where: { studentId: userId },
          });
          await prisma.student.delete({
            where: { id: userId },
          });
          break;
        case "parent":
          // Update students to remove parent reference
          await prisma.student.updateMany({
            where: { parentId: userId },
            data: { parentId: "" },
          });
          await prisma.parent.delete({
            where: { id: userId },
          });
          break;
      }
    } catch (dbError) {
      console.error("Database deletion error:", dbError);
      return NextResponse.json(
        { error: "Failed to delete user data from database" },
        { status: 500 }
      );
    }

    // Delete from Clerk
    try {
      await clerkClient.users.deleteUser(userId);
    } catch (clerkError) {
      console.error("Clerk deletion error:", clerkError);
      return NextResponse.json(
        { error: "Failed to delete user from authentication system" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Account deleted successfully",
    });
  } catch (error: any) {
    console.error("Account deletion error:", error);
    return NextResponse.json(
      { error: "Failed to delete account" },
      { status: 500 }
    );
  }
}