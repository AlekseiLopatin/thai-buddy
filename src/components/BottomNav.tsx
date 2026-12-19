"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/learn", label: "Learn", icon: "🏠" },
  { href: "/letters", label: "Letters", icon: "ก" },
  { href: "/conversations", label: "Conversations", icon: "💬" },
  { href: "/leaderboard", label: "Friends", icon: "🏆" },
  { href: "/profile", label: "Profile", icon: "🧑" },
];

export default function BottomNav() {
  const pathname = usePathname();
  return (
    <nav className="sticky bottom-0 z-10 border-t border-line bg-surface">
      <div className="mx-auto grid max-w-xl grid-cols-[1fr_1fr_auto_1fr_1fr] px-1 sm:grid-cols-5">
        {TABS.map((t) => {
          const active = pathname === t.href;
          return (
            <Link
              key={t.href}
              href={t.href}
              aria-current={active ? "page" : undefined}
              className={`flex min-w-0 flex-col items-center gap-1 px-0.5 py-2 text-[10px] font-bold min-[390px]:text-xs ${
                active ? "text-brand" : "text-muted"
              }`}
            >
              <span className="font-thai text-2xl leading-6">{t.icon}</span>
              {t.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
