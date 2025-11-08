import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useTheme } from "next-themes";

import { HugeiconsIcon } from "@hugeicons/react";
import {
  DocumentCodeIcon,
  TaskDaily01Icon,
  Home01Icon,
  ComputerIcon,
} from "@hugeicons/core-free-icons";
import { usePathname } from "next/navigation";

export function Header() {
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const pathname = usePathname();
  const isHome = pathname === "/";

  // After mounting, we can safely show the theme-dependent content
  useEffect(() => {
    setMounted(true);
  }, []);

  // Function to determine if a link is active
  const isActive = (path: string) => {
    if (path === "/") {
      return pathname === "/";
    }
    return pathname?.startsWith(path);
  };

  // Get classes for navigation links based on active state
  const getLinkClasses = (path: string) => {
    const baseClasses = isHome
      ? "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm transition-all"
      : "flex items-center gap-1.5 transition-colors px-3 py-1.5 rounded-lg";
    const activeClasses = isHome
      ? "bg-white/30 text-white shadow-[0_0_0_1px_rgba(255,255,255,0.35)]"
      : "bg-bytebot-bronze-light-a3 text-bytebot-bronze-light-12";
    const inactiveClasses = isHome
      ? "text-white/70 hover:text-white hover:bg-white/15"
      : "text-bytebot-bronze-dark-9 hover:bg-bytebot-bronze-light-a1 hover:text-bytebot-bronze-light-12";

    return `${baseClasses} ${isActive(path) ? activeClasses : inactiveClasses}`;
  };

  const headerClasses = isHome
    ? "relative flex items-center justify-between rounded-full border border-white/15 bg-white/10 px-6 py-3 shadow-[0_20px_60px_rgba(10,12,30,0.45)] backdrop-blur-2xl text-white"
    : "bg-background flex items-center justify-between border-b p-4";

  return (
    <header className={headerClasses}>
      <div className="flex items-center gap-6">
        {/* Logo without link */}
        <div>
          {mounted ? (
            <Image
              src={
                resolvedTheme === "dark"
                  ? "/bytebot_transparent_logo_white.svg"
                  : "/bytebot_transparent_logo_dark.svg"
              }
              alt="Bytebot Logo"
              width={100}
              height={30}
              className="h-8 w-auto"
            />
          ) : (
            <div className="h-8 w-[110px]" />
          )}
        </div>
        <div
          className={
            isHome
              ? "h-5 border border-l border-white/20"
              : "border-bytebot-bronze-dark-11 h-5 border border-l-[0.5px]"
          }
        ></div>
        <div
          className={isHome ? "flex items-center gap-2 text-white" : "flex items-center gap-2"}
        >
          <Link href="/" className={getLinkClasses("/")}>
            <HugeiconsIcon icon={Home01Icon} className="h-4 w-4" />
            <span className="text-sm">Home</span>
          </Link>
          <Link href="/tasks" className={getLinkClasses("/tasks")}>
            <HugeiconsIcon icon={TaskDaily01Icon} className="h-4 w-4" />
            <span className="text-sm">Tasks</span>
          </Link>
          <Link href="/desktop" className={getLinkClasses("/desktop")}>
            <HugeiconsIcon icon={ComputerIcon} className="h-4 w-4" />
            <span className="text-sm">Desktop</span>
          </Link>
          <Link
            href="https://docs.bytebot.ai/quickstart"
            target="_blank"
            rel="noopener noreferrer"
            className={getLinkClasses("https://docs.bytebot.ai")}
          >
            <HugeiconsIcon icon={DocumentCodeIcon} className="h-4 w-4" />
            <span className="text-sm">Docs</span>
          </Link>
        </div>
      </div>
      {isHome ? (
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-400/15 px-3 py-1 text-xs font-medium uppercase tracking-[0.35em] text-emerald-100">
            <span className="flex h-1.5 w-1.5 rounded-full bg-emerald-300" />
            Local mode
          </span>
        </div>
      ) : (
        <div className="flex items-center gap-3"></div>
      )}
    </header>
  );
}
