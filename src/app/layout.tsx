import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { ClerkProvider } from "@clerk/nextjs";
import dynamic from "next/dynamic";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

const inter = Inter({ subsets: ["latin"] });

// Client-only dev helper
const AuthDebugger = dynamic(() => import("../components/AuthDebugger"), { ssr: false });

export const metadata: Metadata = {
  title: "School Management Dashboard",
  description: "Next.js School Management System",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider>
      <html lang="en">
        <body className={inter.className}>
          {children} <ToastContainer position="bottom-right" theme="dark" />
          {process.env.NODE_ENV === "development" ? (
            // load client-only auth debugger in dev to help diagnose session issues
            <AuthDebugger />
          ) : null}
        </body>
      </html>
    </ClerkProvider>
  );
}
