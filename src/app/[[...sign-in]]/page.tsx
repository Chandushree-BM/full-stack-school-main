"use client";

import { SignIn, useSignIn } from "@clerk/nextjs";
import { useUser, useClerk } from "@clerk/nextjs";
import { clerkClient } from "@clerk/nextjs/server";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const LoginPage = () => {
  const { isLoaded: userLoaded, isSignedIn, user } = useUser();
  const { isLoaded: signInLoaded, signIn } = useSignIn();
  const clerk = useClerk();
  const router = useRouter();
  
  const [error, setError] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  // Clear any existing sessions when the component mounts
  useEffect(() => {
    const cleanupSessions = async () => {
      try {
        if (!clerk?.session) return;

        console.log('Cleaning up existing session...');
        await clerk.signOut();
        
        // Clear browser storage
        if (typeof window !== 'undefined') {
          sessionStorage.clear();
          localStorage.clear();
          
          // Clear all clerk-related cookies
          const cookies = document.cookie.split(';');
          for (let cookie of cookies) {
            const cookieName = cookie.split('=')[0].trim();
            if (cookieName.includes('clerk') || cookieName.includes('__session')) {
              document.cookie = `${cookieName}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;`;
            }
          }
        }
      } catch (err) {
        console.error('Error during session cleanup:', err);
      }
    };

    if (clerk) {
      cleanupSessions();
    }
  }, [clerk]);

  useEffect(() => {
    if (userLoaded && isSignedIn && user) {
      // Get role from Clerk user metadata
      const userRole = (user.publicMetadata as { role?: string })?.role;
      
      console.log('User signed in:', {
        userId: user.id,
        userRole,
        publicMetadata: user.publicMetadata
      });
      
      if (!userRole) {
        setError('No role assigned. Please contact administrator.');
        return;
      }
      
      // Determine the correct route based on role
      let targetRoute = '/';
      switch (userRole) {
        case 'admin':
          targetRoute = '/admin';
          break;
        case 'teacher':
          targetRoute = '/teacher';
          break;
        case 'student':
          targetRoute = '/student';
          break;
        case 'parent':
          targetRoute = '/parent';
          break;
        default:
          targetRoute = '/';
      }
      
      console.log('Navigating to:', targetRoute);
      router.push(targetRoute);
    }
  }, [userLoaded, isSignedIn, user, router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    if (!username || !password) {
      setError("Please enter both username and password");
      setLoading(false);
      return;
    }

    try {
      if (!signInLoaded) {
        throw new Error("Authentication system not ready");
      }

      // Ensure no active session exists
      if (clerk.session) {
        console.log('Found existing session, cleaning up...');
        await clerk.signOut();
        await new Promise(resolve => setTimeout(resolve, 500));
      }

      console.log('Attempting login with:', { username });

      console.log('Starting sign-in process...');
      const result = await signIn.create({
        identifier: username,
        password,
      });
      
      console.log('Sign-in result status:', result.status);
      
      if (result.status !== "complete") {
        throw new Error("Unable to complete sign in");
      }
      
      console.log('Sign-in completed successfully, waiting for session...');

      // Wait for Clerk to fully initialize after sign in
      console.log('Waiting for Clerk session to initialize...');
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Actively wait for session and user with exponential backoff
      let attempts = 0;
      const maxAttempts = 10; // Increased from 5 to 10 attempts
      let foundUser = null;
      
      while (attempts < maxAttempts && !foundUser) {
        try {
          console.log(`Attempt ${attempts + 1}/${maxAttempts} to load user data...`);
          
          // First check session
          const session = await clerk.session;
          console.log('Session state:', session ? 'Found' : 'Not found');
          
          if (!session) {
            console.log('Waiting for session to be established...');
          } else {
            console.log('Session ID:', session.id);
            
            // Then try to get user
            const user = await clerk.user;
            console.log('User state:', user ? 'Found' : 'Not found');
            
            if (user) {
              console.log('Found user data:', {
                id: user.id,
                firstName: user.firstName,
                lastName: user.lastName,
                metadata: user.publicMetadata
              });
              foundUser = user;
              break;
            }
          }
        } catch (err) {
          console.log('Error on attempt', attempts + 1, err);
        }
        
        // Exponential backoff with a maximum of 5 seconds
        const delay = Math.min(Math.pow(2, attempts) * 1000, 5000);
        console.log(`Waiting ${delay}ms before next attempt...`);
        await new Promise(resolve => setTimeout(resolve, delay));
        attempts++;
      }

      if (!foundUser) {
        throw new Error("Failed to load user data after multiple attempts");
      }

      // Update user metadata
      await foundUser.reload();
      
      const userRole = (foundUser.publicMetadata as { role?: string })?.role;
      console.log('User role:', userRole);

      if (!userRole) {
        await clerk.signOut();
        throw new Error("No role assigned to account");
      }

      // Navigate to dashboard
      const targetRoute = `/${userRole}`;
      console.log('Redirecting to:', targetRoute);
      await router.push(targetRoute);
    } catch (err: any) {
      console.error('Login error:', err);
      const errorMessage = err.errors?.[0]?.message || 
                        err.message || 
                        "An error occurred during sign in";
      
      // Attempt to clean up any partial session state
      try {
        console.log('Attempting to clean up session state...');
        
        // Check current session state
        const session = await clerk.session;
        if (session) {
          console.log('Found active session during cleanup, signing out...');
          await clerk.signOut();
        }
        
        // Clear browser storage
        if (typeof window !== 'undefined') {
          console.log('Clearing browser storage...');
          sessionStorage.clear();
          localStorage.clear();
          
          // Clear Clerk-related cookies
          const cookies = document.cookie.split(';');
          for (let cookie of cookies) {
            const cookieName = cookie.split('=')[0].trim();
            if (cookieName.includes('clerk') || cookieName.includes('__session')) {
              document.cookie = `${cookieName}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;`;
            }
          }
        }
        
        console.log('Cleanup completed');
      } catch (cleanupErr) {
        console.error('Error during cleanup:', cleanupErr);
      }
      
      setError(errorMessage);
    } finally {
      setLoading(false);
      console.log('Login process completed');
    }
  };

  return (
    <div className="h-screen flex items-center justify-center bg-lamaSkyLight">
      <form onSubmit={handleLogin} className="bg-white p-12 rounded-md shadow-2xl flex flex-col gap-2">
        <h1 className="text-xl font-bold flex items-center gap-2">
          <Image src="/logo.png" alt="" width={24} height={24} />
          SchooL
        </h1>
        <h2 className="text-gray-400">Sign in to your account</h2>
        
        {error && (
          <div className="text-sm text-red-400 bg-red-50 p-2 rounded">{error}</div>
        )}

        <div className="flex flex-col gap-2">
          <label className="text-xs text-gray-500">
            Username
          </label>
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            className="p-2 rounded-md ring-1 ring-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
            disabled={loading}
          />
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-xs text-gray-500">
            Password
          </label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className="p-2 rounded-md ring-1 ring-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
            disabled={loading}
          />
        </div>

        <button 
          type="submit"
          disabled={loading || !signInLoaded}
          className="bg-blue-500 text-white my-1 rounded-md text-sm p-[10px] hover:bg-blue-600 
                   disabled:bg-blue-300 disabled:cursor-not-allowed transition-colors"
        >
          {loading ? "Signing in..." : "Sign In"}
        </button>
      </form>
    </div>
  );
};

export default LoginPage;