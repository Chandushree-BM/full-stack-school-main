import prisma from "@/lib/prisma";

export default async function DatabaseTestPage() {
  try {
    const adminCount = await prisma.admin.count();
    const teacherCount = await prisma.teacher.count();
    const studentCount = await prisma.student.count();
    const parentCount = await prisma.parent.count();
    const classCount = await prisma.class.count();
    const subjectCount = await prisma.subject.count();

    return (
      <div className="p-8 max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-6">Database Connection Test</h1>
        
        <div className="bg-green-50 border border-green-200 rounded-lg p-6 mb-6">
          <h2 className="text-xl font-semibold text-green-800 mb-4">✅ Database Connected!</h2>
          <p className="text-green-700">Successfully connected to PostgreSQL database.</p>
        </div>

        <div className="bg-white shadow rounded-lg p-6">
          <h2 className="text-xl font-semibold mb-4">Database Records</h2>
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-purple-100 p-4 rounded">
              <h3 className="font-semibold text-purple-800">Admins</h3>
              <p className="text-3xl font-bold text-purple-600">{adminCount}</p>
            </div>
            <div className="bg-blue-100 p-4 rounded">
              <h3 className="font-semibold text-blue-800">Teachers</h3>
              <p className="text-3xl font-bold text-blue-600">{teacherCount}</p>
            </div>
            <div className="bg-green-100 p-4 rounded">
              <h3 className="font-semibold text-green-800">Students</h3>
              <p className="text-3xl font-bold text-green-600">{studentCount}</p>
            </div>
            <div className="bg-yellow-100 p-4 rounded">
              <h3 className="font-semibold text-yellow-800">Parents</h3>
              <p className="text-3xl font-bold text-yellow-600">{parentCount}</p>
            </div>
            <div className="bg-pink-100 p-4 rounded">
              <h3 className="font-semibold text-pink-800">Classes</h3>
              <p className="text-3xl font-bold text-pink-600">{classCount}</p>
            </div>
            <div className="bg-indigo-100 p-4 rounded">
              <h3 className="font-semibold text-indigo-800">Subjects</h3>
              <p className="text-3xl font-bold text-indigo-600">{subjectCount}</p>
            </div>
          </div>
        </div>

        <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
          <p className="text-sm text-blue-800">
            <strong>✓ Database is working correctly!</strong> If you see numbers above, your database connection and data are fine.
          </p>
        </div>
      </div>
    );
  } catch (error: any) {
    return (
      <div className="p-8 max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-6">Database Connection Test</h1>
        
        <div className="bg-red-50 border border-red-200 rounded-lg p-6">
          <h2 className="text-xl font-semibold text-red-800 mb-4">❌ Database Error!</h2>
          <p className="text-red-700 mb-4">Failed to connect to the database.</p>
          <div className="bg-white p-4 rounded border border-red-300">
            <p className="font-mono text-sm text-red-600">{error.message}</p>
          </div>
          <div className="mt-4 text-sm text-red-700">
            <p><strong>Possible solutions:</strong></p>
            <ul className="list-disc ml-5 mt-2">
              <li>Check your DATABASE_URL in .env.local</li>
              <li>Make sure PostgreSQL is running</li>
              <li>Run: npx prisma migrate deploy</li>
              <li>Run: npx prisma db seed</li>
            </ul>
          </div>
        </div>
      </div>
    );
  }
}
