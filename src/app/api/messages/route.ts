import { auth } from "@clerk/nextjs/server";
import prisma from "@/lib/prisma";
import { NextResponse } from "next/server";

// GET - Fetch messages for current user
export async function GET(request: Request) {
  try {
    const { userId, sessionClaims } = auth();
    const role = (sessionClaims?.metadata as { role?: string })?.role;

    if (!userId || !role) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Fetch messages where user is recipient
    const messages = await (prisma as any).message.findMany({
      where: {
        recipientId: userId,
        recipientRole: role,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    // Get sender information for each message
    const messagesWithSender = await Promise.all(
      messages.map(async (message: any) => {
        let senderName = "Unknown";
        let senderAvatar = "??";

        try {
          switch (message.senderRole) {
            case "admin":
              const admin = await prisma.admin.findUnique({
                where: { id: message.senderId },
                select: { username: true },
              });
              senderName = admin?.username || "Admin";
              senderAvatar = "AD";
              break;

            case "teacher":
              const teacher = await prisma.teacher.findUnique({
                where: { id: message.senderId },
                select: { name: true, surname: true },
              });
              senderName = teacher
                ? `${teacher.name} ${teacher.surname}`
                : "Teacher";
              senderAvatar = teacher
                ? `${teacher.name[0]}${teacher.surname[0]}`
                : "TC";
              break;

            case "student":
              const student = await prisma.student.findUnique({
                where: { id: message.senderId },
                select: { name: true, surname: true },
              });
              senderName = student
                ? `${student.name} ${student.surname}`
                : "Student";
              senderAvatar = student
                ? `${student.name[0]}${student.surname[0]}`
                : "ST";
              break;

            case "parent":
              const parent = await prisma.parent.findUnique({
                where: { id: message.senderId },
                select: { name: true, surname: true },
              });
              senderName = parent
                ? `${parent.name} ${parent.surname}`
                : "Parent";
              senderAvatar = parent
                ? `${parent.name[0]}${parent.surname[0]}`
                : "PR";
              break;
          }
        } catch (error) {
          console.error("Error fetching sender:", error);
        }

        // Calculate time ago
        const now = new Date();
        const messageDate = new Date(message.createdAt);
        const diffInMs = now.getTime() - messageDate.getTime();
        const diffInHours = Math.floor(diffInMs / (1000 * 60 * 60));
        const diffInDays = Math.floor(diffInHours / 24);

        let timeAgo = "";
        if (diffInHours < 1) {
          const diffInMinutes = Math.floor(diffInMs / (1000 * 60));
          timeAgo = `${diffInMinutes} minute${diffInMinutes !== 1 ? "s" : ""} ago`;
        } else if (diffInHours < 24) {
          timeAgo = `${diffInHours} hour${diffInHours !== 1 ? "s" : ""} ago`;
        } else {
          timeAgo = `${diffInDays} day${diffInDays !== 1 ? "s" : ""} ago`;
        }

        return {
          id: message.id,
          sender: senderName,
          subject: message.subject,
          preview: message.body.substring(0, 60) + "...",
          body: message.body,
          time: timeAgo,
          read: message.read,
          avatar: senderAvatar,
        };
      })
    );

    return NextResponse.json({ messages: messagesWithSender });
  } catch (error) {
    console.error("Error fetching messages:", error);
    return NextResponse.json(
      { error: "Failed to fetch messages" },
      { status: 500 }
    );
  }
}

// POST - Send a new message
export async function POST(request: Request) {
  try {
    const { userId, sessionClaims } = auth();
    const role = (sessionClaims?.metadata as { role?: string })?.role;

    if (!userId || !role) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { recipientId, recipientRole, subject, messageBody } = body;

    if (!recipientId || !recipientRole || !subject || !messageBody) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    // Create message
    const message = await (prisma as any).message.create({
      data: {
        senderId: userId,
        senderRole: role,
        recipientId,
        recipientRole,
        subject,
        body: messageBody,
      },
    });

    return NextResponse.json({ message, success: true });
  } catch (error) {
    console.error("Error sending message:", error);
    return NextResponse.json(
      { error: "Failed to send message" },
      { status: 500 }
    );
  }
}
