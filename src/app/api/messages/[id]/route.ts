import { auth } from "@clerk/nextjs/server";
import prisma from "@/lib/prisma";
import { NextResponse } from "next/server";

// PATCH - Mark message as read
export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { userId } = auth();

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const messageId = parseInt(params.id);

    // Update message to mark as read
    const message = await (prisma as any).message.update({
      where: {
        id: messageId,
        recipientId: userId, // Ensure user can only mark their own messages as read
      },
      data: {
        read: true,
      },
    });

    return NextResponse.json({ message, success: true });
  } catch (error) {
    console.error("Error marking message as read:", error);
    return NextResponse.json(
      { error: "Failed to update message" },
      { status: 500 }
    );
  }
}

// DELETE - Delete message
export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { userId } = auth();

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const messageId = parseInt(params.id);

    // Delete message (only if user is recipient)
    await (prisma as any).message.delete({
      where: {
        id: messageId,
        recipientId: userId,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting message:", error);
    return NextResponse.json(
      { error: "Failed to delete message" },
      { status: 500 }
    );
  }
}
