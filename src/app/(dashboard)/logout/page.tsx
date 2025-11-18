"use client";

import { useClerk } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const LogoutPage = () => {
  const { signOut } = useClerk();
  const router = useRouter();
  const [isLoggingOut, setIsLoggingOut] = useState(true);

  useEffect(() => {
    const handleLogout = async () => {
      try {
        setIsLoggingOut(true);
        
        // Clear any cached data BEFORE signing out
        if (typeof window !== 'undefined') {
          localStorage.clear();
          sessionStorage.clear();
        }
        
        // Sign out with redirect to root
        await signOut({ redirectUrl: '/' });
        
      } catch (error) {
        console.error('Logout error:', error);
        // Force redirect even on error
        if (typeof window !== 'undefined') {
          window.location.href = '/';
        }
      } finally {
        setIsLoggingOut(false);
      }
    };

    handleLogout();
  }, [signOut, router]);

  return (
    <div className="bg-white p-4 rounded-md flex-1 m-4 mt-0">
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-500">
            {isLoggingOut ? 'Logging out...' : 'Redirecting...'}
          </p>
        </div>
      </div>
    </div>
  );
};

export default LogoutPage;
