"use client";

import { useUser, useAuth } from "@clerk/nextjs";
import { useRouter } from "next/navigation";

export default function DebugAuthPage() {
  const { isLoaded, isSignedIn, user } = useUser();
  const { signOut } = useAuth();
  const router = useRouter();

  if (!isLoaded) {
    return <div className="p-8">Loading...</div>;
  }

  if (!isSignedIn) {
    return (
      <div className="p-8">
        <h1 className="text-2xl font-bold mb-4">Not Signed In</h1>
        <p>You are not currently signed in.</p>
        <button 
          onClick={() => router.push('/sign-in')}
          className="mt-4 bg-blue-500 text-white px-4 py-2 rounded"
        >
          Go to Sign In
        </button>
      </div>
    );
  }

  const userRole = (user.publicMetadata as { role?: string })?.role;

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold mb-6">Authentication Debug Info</h1>
      
      <div className="bg-white shadow rounded-lg p-6 mb-6">
        <h2 className="text-xl font-semibold mb-4">User Information</h2>
        <div className="space-y-2">
          <p><strong>User ID:</strong> {user.id}</p>
          <p><strong>Username:</strong> {user.username || 'Not set'}</p>
          <p><strong>Email:</strong> {user.primaryEmailAddress?.emailAddress || 'Not set'}</p>
          <p><strong>First Name:</strong> {user.firstName || 'Not set'}</p>
          <p><strong>Last Name:</strong> {user.lastName || 'Not set'}</p>
        </div>
      </div>

      <div className="bg-white shadow rounded-lg p-6 mb-6">
        <h2 className="text-xl font-semibold mb-4">Role Information</h2>
        <div className="space-y-2">
          <p><strong>Current Role:</strong> 
            <span className={`ml-2 px-3 py-1 rounded ${userRole ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
              {userRole || 'NOT SET'}
            </span>
          </p>
          {!userRole && (
            <div className="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded">
              <p className="text-yellow-800 font-semibold">⚠️ No Role Assigned!</p>
              <p className="text-sm mt-2">To access the dashboard, you need to set a role in Clerk:</p>
              <ol className="list-decimal ml-5 mt-2 text-sm space-y-1">
                <li>Go to Clerk Dashboard</li>
                <li>Find your user</li>
                <li>Edit → Metadata → Public metadata</li>
                <li>Add: <code className="bg-gray-100 px-2 py-1 rounded">{'{"role": "admin"}'}</code></li>
              </ol>
            </div>
          )}
        </div>
      </div>

      <div className="bg-white shadow rounded-lg p-6 mb-6">
        <h2 className="text-xl font-semibold mb-4">Public Metadata (Raw)</h2>
        <pre className="bg-gray-100 p-4 rounded overflow-auto text-sm">
          {JSON.stringify(user.publicMetadata, null, 2)}
        </pre>
      </div>

      <div className="bg-white shadow rounded-lg p-6 mb-6">
        <h2 className="text-xl font-semibold mb-4">Actions</h2>
        <div className="space-x-4">
          {userRole && (
            <button
              onClick={() => router.push(`/${userRole}`)}
              className="bg-green-500 text-white px-6 py-2 rounded hover:bg-green-600"
            >
              Go to {userRole.charAt(0).toUpperCase() + userRole.slice(1)} Dashboard
            </button>
          )}
          <button
            onClick={() => signOut(() => router.push('/sign-in'))}
            className="bg-red-500 text-white px-6 py-2 rounded hover:bg-red-600"
          >
            Sign Out
          </button>
        </div>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded p-4">
        <p className="text-sm text-blue-800">
          <strong>Tip:</strong> If you see issues, try signing out and back in after setting the role in Clerk dashboard.
        </p>
      </div>
    </div>
  );
}
