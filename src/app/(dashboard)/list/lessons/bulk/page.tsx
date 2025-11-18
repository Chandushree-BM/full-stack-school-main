import BulkLessonsForm from "@/components/forms/BulkLessonsForm";
import prisma from "@/lib/prisma";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

export default async function BulkLessonsPage() {
  const { sessionClaims } = auth();
  const role = (sessionClaims?.metadata as { role?: string })?.role;
  if (role !== "admin") redirect("/list/lessons");

  const [classes, teachers, subjects] = await Promise.all([
    prisma.class.findMany({ select: { id: true, name: true } }),
    prisma.teacher.findMany({ select: { id: true, name: true, surname: true } }),
    prisma.subject.findMany({ select: { id: true, name: true } }),
  ]);

  return (
    <div className="bg-white p-4 rounded-md flex-1 m-4 mt-0">
      <div className="flex items-center justify-between">
        <h1 className="hidden md:block text-lg font-semibold">Bulk Create Lessons</h1>
      </div>
      <div className="mt-4">
        <BulkLessonsForm relatedData={{ classes, teachers, subjects }} />
      </div>
    </div>
  );
}
