import { auth } from "@clerk/nextjs/server";
import prisma from "@/lib/prisma";

export default async function AdminDebugPage() {
  const { userId, sessionClaims } = auth();
  
  // Fetch counts
  let adminCount = 0;
  let teacherCount = 0;
  let studentCount = 0;
  let parentCount = 0;
  let eventCount = 0;
  let error = null;
  
  try {
    adminCount = await prisma.admin.count();
    teacherCount = await prisma.teacher.count();
    studentCount = await prisma.student.count();
    parentCount = await prisma.parent.count();
    eventCount = await prisma.event.count();
  } catch (err: any) {
    error = err.message;
  }
  
  return (
    <div className="p-8 bg-white min-h-screen">
      <h1 className="text-3xl font-bold mb-6">🔍 Admin Debug Page</h1>
      
      <div className="space-y-6">
        <div className="border rounded-lg p-4">
          <h2 className="text-xl font-semibold mb-3">📋 Authentication Status</h2>
          <div className="space-y-2 font-mono text-sm">
            <p><strong>User ID:</strong> {userId || "❌ NOT AUTHENTICATED"}</p>
            <p><strong>Has Session Claims:</strong> {sessionClaims ? "✅ Yes" : "❌ No"}</p>
            <p><strong>User Role:</strong> {(sessionClaims?.metadata as { role?: string })?.role || "❌ NOT SET"}</p>
            <p><strong>Session Metadata:</strong></p>
            <pre className="bg-gray-100 p-2 rounded overflow-auto">
              {JSON.stringify(sessionClaims?.metadata, null, 2)}
            </pre>
          </div>
        </div>
        
        <div className="border rounded-lg p-4">
          <h2 className="text-xl font-semibold mb-3">📊 Database Counts</h2>
          {error ? (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
              <strong>Error:</strong> {error}
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <div className="bg-blue-100 p-4 rounded text-center">
                <div className="text-3xl font-bold">{adminCount}</div>
                <div className="text-sm">Admins</div>
              </div>
              <div className="bg-green-100 p-4 rounded text-center">
                <div className="text-3xl font-bold">{teacherCount}</div>
                <div className="text-sm">Teachers</div>
              </div>
              <div className="bg-yellow-100 p-4 rounded text-center">
                <div className="text-3xl font-bold">{studentCount}</div>
                <div className="text-sm">Students</div>
              </div>
              <div className="bg-purple-100 p-4 rounded text-center">
                <div className="text-3xl font-bold">{parentCount}</div>
                <div className="text-sm">Parents</div>
              </div>
              <div className="bg-pink-100 p-4 rounded text-center">
                <div className="text-3xl font-bold">{eventCount}</div>
                <div className="text-sm">Events</div>
              </div>
            </div>
          )}
        </div>
        
        <div className="border border-yellow-400 rounded-lg p-4 bg-yellow-50">
          <h2 className="text-xl font-semibold mb-3">⚠️ Important Next Steps</h2>
          <ol className="list-decimal list-inside space-y-2">
            <li><strong>Configure Clerk Session Token:</strong>
              <ul className="list-disc list-inside ml-6 mt-1">
                <li>Go to Clerk Dashboard → Sessions → Customize session token</li>
                <li>Add this to session claims: <code className="bg-white px-2 py-1 rounded">{'{"metadata": "{{user.public_metadata}}"}'}</code></li>
                <li>Click Save</li>
              </ul>
            </li>
            <li><strong>Sign out and sign back in</strong> for session token changes to take effect</li>
            <li><strong>Check if role appears above</strong> - it should show "admin" instead of "NOT SET"</li>
          </ol>
        </div>
        
        <div className="border rounded-lg p-4">
          <h2 className="text-xl font-semibold mb-3">🧪 Quick Tests</h2>
          <div className="space-y-2">
            <a href="/admin" className="block bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600">
              Go to Admin Dashboard
            </a>
            <a href="/test-db" className="block bg-green-500 text-white px-4 py-2 rounded hover:bg-green-600">
              Test Database Connection
            </a>
            <a href="/api/dashboard/events" className="block bg-purple-500 text-white px-4 py-2 rounded hover:bg-purple-600" target="_blank">
              Test Events API (opens in new tab)
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
