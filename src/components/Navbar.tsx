"use client";

import { UserButton, useUser } from "@clerk/nextjs";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

const Navbar = () => {
  const { user } = useUser();
  const [announcementCount, setAnnouncementCount] = useState(0);
  const [messageCount, setMessageCount] = useState(0);

  useEffect(() => {
    // Fetch announcement count
    const fetchAnnouncementCount = async () => {
      try {
        const response = await fetch("/api/announcements/count");
        if (response.ok) {
          const data = await response.json();
          setAnnouncementCount(data.count || 0);
        }
      } catch (error) {
        console.error("Failed to fetch announcement count:", error);
        setAnnouncementCount(0);
      }
    };

    // Fetch message count
    const fetchMessageCount = async () => {
      try {
        const response = await fetch("/api/messages/count");
        if (response.ok) {
          const data = await response.json();
          setMessageCount(data.count || 0);
        }
      } catch (error) {
        console.error("Failed to fetch message count:", error);
        setMessageCount(0);
      }
    };

    if (user) {
      fetchAnnouncementCount();
      fetchMessageCount();
    }
  }, [user]);

  return (
    <div className="flex items-center justify-between p-4">
      {/* SEARCH BAR */}
      <div className="hidden md:flex items-center gap-2 text-xs rounded-full ring-[1.5px] ring-gray-300 px-2">
        <Image src="/search.png" alt="" width={14} height={14} />
        <input
          type="text"
          placeholder="Search..."
          className="w-[200px] p-2 bg-transparent outline-none"
        />
      </div>
      {/* ICONS AND USER */}
      <div className="flex items-center gap-6 justify-end w-full">
        <Link
          href="/list/messages"
          className="bg-white rounded-full w-7 h-7 flex items-center justify-center cursor-pointer relative hover:bg-gray-100 transition-colors"
          title="Messages"
        >
          <Image src="/message.png" alt="Messages" width={20} height={20} />
          {messageCount > 0 && (
            <div className="absolute -top-3 -right-3 w-5 h-5 flex items-center justify-center bg-green-500 text-white rounded-full text-xs">
              {messageCount}
            </div>
          )}
        </Link>
        <Link
          href="/list/announcements"
          className="bg-white rounded-full w-7 h-7 flex items-center justify-center cursor-pointer relative hover:bg-gray-100 transition-colors"
          title="Announcements"
        >
          <Image src="/announcement.png" alt="Announcements" width={20} height={20} />
          {announcementCount > 0 && (
            <div className="absolute -top-3 -right-3 w-5 h-5 flex items-center justify-center bg-purple-500 text-white rounded-full text-xs">
              {announcementCount}
            </div>
          )}
        </Link>
        <div className="flex flex-col">
          <span className="text-xs leading-3 font-medium">
            {user?.firstName && user?.lastName
              ? `${user.firstName} ${user.lastName}`
              : user?.username || "User"}
          </span>
          <span className="text-[10px] text-gray-500 text-right">
            {user?.publicMetadata?.role as string}
          </span>
        </div>
        {/* <Image src="/avatar.png" alt="" width={36} height={36} className="rounded-full"/> */}
        <UserButton />
      </div>
    </div>
  );
};

export default Navbar;
