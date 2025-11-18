"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ReactNode } from "react";

type Props = {
  href: string;
  children: ReactNode;
};

export default function MenuItemLink({ href, children }: Props) {
  const pathname = usePathname();
  const isActive = pathname === href || (href !== "/" && pathname.startsWith(href));

  const baseClass = "flex items-center justify-center lg:justify-start gap-4 py-2 md:px-2 rounded-md";
  const stateClass = isActive ? "bg-lamaSkyLight text-black" : "text-gray-500 hover:bg-lamaSkyLight";

  return (
    <Link href={href} aria-current={isActive ? "page" : undefined} className={`${baseClass} ${stateClass}`}>
      {children}
    </Link>
  );
}