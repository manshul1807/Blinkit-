"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PersonSwitcher } from "./PersonSwitcher";

const LINKS = [
  { href: "/", label: "Overview" },
  { href: "/markers", label: "Health Markers" },
  { href: "/medicines", label: "Medicines" },
  { href: "/diet", label: "Diet" },
  { href: "/settings", label: "Settings" },
];

export function NavBar() {
  const pathname = usePathname();

  return (
    <header className="border-b border-gray-200 bg-white">
      <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center justify-between gap-4">
          <span className="text-lg font-semibold text-emerald-700">Family Health Dashboard</span>
          <div className="sm:hidden">
            <PersonSwitcher />
          </div>
        </div>
        <nav className="flex flex-wrap gap-1">
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                pathname === link.href
                  ? "bg-emerald-100 text-emerald-800"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="hidden sm:block">
          <PersonSwitcher />
        </div>
      </div>
    </header>
  );
}
