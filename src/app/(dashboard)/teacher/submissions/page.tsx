import { auth } from "@clerk/nextjs/server";
import TeacherSubmissionsList from "@/components/TeacherSubmissionsList";

export default async function TeacherSubmissionsPage() {
  const { userId, sessionClaims } = auth();
  const role = (sessionClaims?.metadata as { role?: string })?.role;
  if (!userId || role !== 'teacher') {
    return (
      <div className="p-4">Unauthorized</div>
    );
  }
  return (
    <div className="p-4">
      <h1 className="text-xl font-semibold mb-4">Incoming Submissions</h1>
      <TeacherSubmissionsList />
    </div>
  );
}
