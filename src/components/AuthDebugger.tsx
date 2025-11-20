"use client";

import { useEffect } from "react";
import { useUser, useClerk } from "@clerk/nextjs";

export default function AuthDebugger() {
  const { isLoaded: userLoaded, isSignedIn, user } = useUser();
  const clerk = useClerk();

  useEffect(() => {
    let stopped = false;

    const dump = async () => {
      try {
        const session = clerk ? await (clerk as any).session : null;
        console.log("[AuthDebugger] status", {
          timestamp: new Date().toISOString(),
          userLoaded,
          isSignedIn,
          userId: user?.id || null,
          userPublicMetadata: user?.publicMetadata || null,
          hasClientSession: !!session,
          sessionId: session?.id || null,
          cookies: typeof document !== 'undefined' ? document.cookie : null,
        });
      } catch (err) {
        console.warn("[AuthDebugger] failed to read session:", err);
      }
    };

    // initial
    dump();
    const id = setInterval(() => {
      if (stopped) return;
      void dump();
    }, 30_000); // every 30s

    return () => {
      stopped = true;
      clearInterval(id);
    };
  }, [clerk, userLoaded, isSignedIn, user]);

  return null;
}
