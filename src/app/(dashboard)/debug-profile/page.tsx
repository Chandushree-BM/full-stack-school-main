import { auth } from "@clerk/nextjs/server";
import prisma from "@/lib/prisma";

const DebugProfilePage = async () => {
  const { userId, sessionClaims } = auth();
  const role = (sessionClaims?.metadata as { role?: string })?.role;

  let adminData = null;
  let teacherData = null;
  let studentData = null;
  let parentData = null;

  // Try to fetch data from all tables to see what exists
  try {
    adminData = await prisma.admin.findUnique({
      where: { id: userId! },
    });
  } catch (e: any) {
    console.log("Admin fetch error:", e.message);
  }

  try {
    teacherData = await prisma.teacher.findUnique({
      where: { id: userId! },
    });
  } catch (e: any) {
    console.log("Teacher fetch error:", e.message);
  }

  try {
    studentData = await prisma.student.findUnique({
      where: { id: userId! },
    });
  } catch (e: any) {
    console.log("Student fetch error:", e.message);
  }

  try {
    parentData = await prisma.parent.findUnique({
      where: { id: userId! },
    });
  } catch (e: any) {
    console.log("Parent fetch error:", e.message);
  }

  return (
    <div className="flex-1 p-4">
      <h1 className="text-2xl font-bold mb-4">Debug Profile Page</h1>
      <div className="bg-white p-6 rounded-md space-y-4">
        <div>
          <h2 className="font-bold">Clerk Info:</h2>
          <p>User ID: {userId || "Not found"}</p>
          <p>Role: {role || "Not set"}</p>
        </div>

        <div>
          <h2 className="font-bold">Database Check:</h2>
          <p>Admin Data: {adminData ? "✅ Found" : "❌ Not found"}</p>
          <p>Teacher Data: {teacherData ? "✅ Found" : "❌ Not found"}</p>
          <p>Student Data: {studentData ? "✅ Found" : "❌ Not found"}</p>
          <p>Parent Data: {parentData ? "✅ Found" : "❌ Not found"}</p>
        </div>

        {adminData && (
          <div>
            <h2 className="font-bold">Admin Data:</h2>
            <pre className="bg-gray-100 p-2 rounded text-xs overflow-auto">
              {JSON.stringify(adminData, null, 2)}
            </pre>
          </div>
        )}

        {teacherData && (
          <div>
            <h2 className="font-bold">Teacher Data:</h2>
            <pre className="bg-gray-100 p-2 rounded text-xs overflow-auto">
              {JSON.stringify(teacherData, null, 2)}
            </pre>
          </div>
        )}

        {studentData && (
          <div>
            <h2 className="font-bold">Student Data:</h2>
            <pre className="bg-gray-100 p-2 rounded text-xs overflow-auto">
              {JSON.stringify(studentData, null, 2)}
            </pre>
          </div>
        )}

        {parentData && (
          <div>
            <h2 className="font-bold">Parent Data:</h2>
            <pre className="bg-gray-100 p-2 rounded text-xs overflow-auto">
              {JSON.stringify(parentData, null, 2)}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
};

export default DebugProfilePage;
