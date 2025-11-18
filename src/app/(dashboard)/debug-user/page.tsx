import { auth, currentUser } from "@clerk/nextjs/server";
import prisma from "@/lib/prisma";

export default async function DebugUserPage() {
  const { userId, sessionClaims } = auth();
  const user = await currentUser();
  const role = (sessionClaims?.metadata as { role?: string })?.role;

  // Check if user exists in database based on role
  let dbUser = null;
  
  if (role === "teacher") {
    dbUser = await prisma.teacher.findUnique({
      where: { id: userId! },
      select: {
        id: true,
        username: true,
        name: true,
        surname: true,
        email: true,
      },
    });
  } else if (role === "student") {
    dbUser = await prisma.student.findUnique({
      where: { id: userId! },
      select: {
        id: true,
        username: true,
        name: true,
        surname: true,
        email: true,
      },
    });
  } else if (role === "admin") {
    dbUser = await prisma.admin.findUnique({
      where: { id: userId! },
      select: {
        id: true,
        username: true,
      },
    });
  }

  return (
    <div className="p-8 bg-white rounded-md m-4">
      <h1 className="text-2xl font-bold mb-6">🔍 User Debug Information</h1>
      
      <div className="space-y-6">
        {/* Clerk User Info */}
        <div className="border p-4 rounded-md">
          <h2 className="text-xl font-semibold mb-3 text-blue-600">
            Clerk Authentication Data
          </h2>
          <div className="space-y-2">
            <p><strong>User ID:</strong> <code className="bg-gray-100 px-2 py-1 rounded">{userId}</code></p>
            <p><strong>Username:</strong> <code className="bg-gray-100 px-2 py-1 rounded">{user?.username}</code></p>
            <p><strong>First Name:</strong> {user?.firstName}</p>
            <p><strong>Last Name:</strong> {user?.lastName}</p>
            <p><strong>Email:</strong> {user?.emailAddresses[0]?.emailAddress}</p>
            <p><strong>Role (from metadata):</strong> <span className="font-bold text-green-600">{role}</span></p>
          </div>
        </div>

        {/* Database User Info */}
        <div className="border p-4 rounded-md">
          <h2 className="text-xl font-semibold mb-3 text-purple-600">
            💾 Database User Data
          </h2>
          {dbUser ? (
            <div className="space-y-2">
              <p><strong>Database ID:</strong> <code className="bg-gray-100 px-2 py-1 rounded">{dbUser.id}</code></p>
              <p><strong>Database Username:</strong> <code className="bg-gray-100 px-2 py-1 rounded">{dbUser.username}</code></p>
              {'name' in dbUser && typeof dbUser.name === 'string' && (
                <>
                  <p><strong>Name:</strong> {dbUser.name}</p>
                  <p><strong>Surname:</strong> {'surname' in dbUser && typeof dbUser.surname === 'string' ? dbUser.surname : 'N/A'}</p>
                  <p><strong>Full Name:</strong> <span className="font-bold text-orange-600">{dbUser.name} {'surname' in dbUser && typeof dbUser.surname === 'string' ? dbUser.surname : ''}</span></p>
                </>
              )}
              {'email' in dbUser && typeof dbUser.email === 'string' && <p><strong>Email:</strong> {dbUser.email}</p>}
            </div>
          ) : (
            <p className="text-red-600 font-bold">⚠️ No user found in database with ID: {userId}</p>
          )}
        </div>

        {/* Comparison */}
        <div className="border p-4 rounded-md bg-yellow-50">
          <h2 className="text-xl font-semibold mb-3 text-orange-600">
            ⚡ Issue Analysis
          </h2>
          <div className="space-y-2">
            {userId === "johndoe" ? (
              <p className="text-red-600 font-bold">
                ❌ Your Clerk user ID is "johndoe" - This is causing the issue!
              </p>
            ) : (
              <p className="text-green-600">
                ✅ Your Clerk user ID is NOT "johndoe"
              </p>
            )}
            
            {user?.username === "johndoe" ? (
              <p className="text-red-600 font-bold">
                ❌ Your Clerk username is "johndoe" - This might appear in some places
              </p>
            ) : (
              <p className="text-green-600">
                ✅ Your Clerk username is NOT "johndoe"
              </p>
            )}

            {dbUser && 'username' in dbUser && dbUser.username === "johndoe" ? (
              <p className="text-red-600 font-bold">
                ❌ Your database username is "johndoe"
              </p>
            ) : (
              <p className="text-green-600">
                ✅ Your database username is NOT "johndoe" (or no DB user found)
              </p>
            )}
          </div>
        </div>

        {/* Recommendations */}
        <div className="border p-4 rounded-md bg-blue-50">
          <h2 className="text-xl font-semibold mb-3 text-blue-600">
            💡 Recommendations
          </h2>
          <ul className="list-disc list-inside space-y-2">
            <li>If you see "johndoe" anywhere above, that's where it's coming from</li>
            <li>Check your Clerk dashboard and verify the user details</li>
            <li>If the database user is missing, you need to create it</li>
            <li>Make sure Clerk user ID matches the database user ID</li>
            <li>The seed file creates an admin "johndoe" - make sure you're not using that account</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
