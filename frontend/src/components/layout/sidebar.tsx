"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Receipt,
  ClipboardCheck,
  Package,
  BarChart3,
  Users,
  Bell,
  Settings,
} from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { cn } from "@/lib/utils";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  roles?: string[];
}

const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/claims", label: "Expense Claims", icon: Receipt },
  { href: "/approvals", label: "Approvals", icon: ClipboardCheck, roles: ["L1_APPROVER", "L2_APPROVER"] },
  { href: "/assets", label: "Assets", icon: Package },
  { href: "/reports", label: "Reports", icon: BarChart3, roles: ["ADMIN", "FINANCE", "L2_APPROVER"] },
  { href: "/admin/users", label: "Administration", icon: Settings, roles: ["ADMIN"] },
  { href: "/notifications", label: "Notifications", icon: Bell },
];

export function Sidebar(): React.JSX.Element {
  const pathname = usePathname();
  const { hasRole, user } = useAuth();

  const visibleItems = NAV_ITEMS.filter((item) => !item.roles || (user && hasRole(...item.roles)));

  return (
    <aside className="hidden w-64 shrink-0 border-r bg-card md:flex md:flex-col">
      <div className="flex h-14 items-center gap-2 border-b px-4">
        <Users className="h-5 w-5" />
        <span className="font-semibold">MIS System</span>
      </div>
      <nav className="flex-1 space-y-1 p-3">
        {visibleItems.map((item) => {
          const active = pathname === item.href || pathname.startsWith(item.href + "/");
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                active
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
              )}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
