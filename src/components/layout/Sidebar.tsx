"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CHANNELS } from "@/lib/config/channels";
import { Separator } from "@/components/ui/separator";

const NAV_ITEMS = [
  { href: "/", label: "Command Center", icon: "⚡" },
  { href: "/compare", label: "Compare Channels", icon: "⚖️" },
  { href: "/strategy", label: "Strategy Board", icon: "🎯" },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-56 bg-card border-r flex-shrink-0 flex flex-col h-screen sticky top-0 overflow-y-auto">
      <div className="p-4 border-b">
        <h1 className="font-bold text-base">YouTube Dashboard</h1>
        <p className="text-xs text-muted-foreground mt-0.5">Analytics Overview</p>
      </div>

      <nav className="p-3 space-y-0.5">
        {NAV_ITEMS.map((item) => {
          const isActive =
            item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm transition-colors ${
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "hover:bg-muted text-foreground"
              }`}
            >
              <span>{item.icon}</span>
              {item.label}
            </Link>
          );
        })}
      </nav>

      <Separator className="mx-3 my-1" />

      <div className="p-3">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-3 mb-2">
          Channels
        </p>
        <nav className="space-y-0.5">
          {CHANNELS.map((channel) => {
            const isActive = pathname.startsWith(`/channel/${channel.id}`);
            return (
              <Link
                key={channel.id}
                href={`/channel/${channel.id}`}
                className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm transition-colors ${
                  isActive ? "bg-muted font-medium" : "hover:bg-muted text-muted-foreground"
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full flex-shrink-0"
                  style={{ backgroundColor: channel.color }}
                />
                <span className="truncate">{channel.name}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </aside>
  );
}
