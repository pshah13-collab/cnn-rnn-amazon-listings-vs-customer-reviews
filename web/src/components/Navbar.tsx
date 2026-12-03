"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ThemeToggle } from "./ThemeToggle";
import { Menu, X } from "lucide-react";

const NAV_ITEMS = [
  { label: "Home", href: "/" },
  { label: "Photos (CNN)", href: "/demo" },
  { label: "Reviews (RNN)", href: "/reviews" },
  { label: "Behind the data", href: "/data" },
  { label: "Explore", href: "/explore" },
];

export function Navbar() {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 w-full border-b border-neutral-300 dark:border-neutral-800 bg-real-paper/90 dark:bg-reel-charcoal/90 backdrop-blur-md transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & title */}
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="group flex items-center gap-3 font-semibold text-neutral-900 dark:text-white"
            >
              <div className="flex items-center shadow-sm">
                <span className="flex items-center justify-center px-2 py-1 bg-reel-charcoal text-reel-text text-xs font-mono font-bold border border-neutral-700 rounded-l">
                  CNN
                </span>
                <span className="flex items-center justify-center px-2 py-1 bg-stamp-red text-white text-xs font-mono font-black border border-stamp-red rounded-r">
                  RNN
                </span>
              </div>
              <div className="flex flex-col">
                <span className="font-heading tracking-wide text-lg sm:text-xl font-bold uppercase leading-none">
                  <span className="hidden sm:inline">Amazon </span>Listings vs. <span className="hidden sm:inline">Customer </span>Reviews
                </span>
                <span className="font-mono text-[10px] text-real-muted dark:text-reel-muted tracking-tight">
                  Photos (CNN) + review text (RNN)
                </span>
              </div>
            </Link>
          </div>

          {/* Desktop navigation */}
          <nav className="hidden md:flex items-center gap-1">
            {NAV_ITEMS.map((item) => {
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-3 py-1.5 text-xs font-mono font-medium uppercase tracking-wider rounded transition-colors ${
                    isActive
                      ? "text-stamp-red font-bold bg-[#E8DFC9] dark:bg-neutral-800 border-b-2 border-stamp-red"
                      : "text-neutral-700 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white hover:bg-neutral-200/50 dark:hover:bg-neutral-800/50"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Right actions */}
          <div className="flex items-center gap-2">
            <ThemeToggle />

            {/* Mobile menu button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden inline-flex items-center justify-center p-2 rounded text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200/60 dark:hover:bg-neutral-800 focus:outline-none"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5" />
              ) : (
                <Menu className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile dropdown */}
        {mobileMenuOpen && (
          <div className="md:hidden py-3 border-t border-neutral-300 dark:border-neutral-800 space-y-1">
            {NAV_ITEMS.map((item) => {
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`block px-3 py-2 rounded text-sm font-mono uppercase tracking-wider transition-colors ${
                    isActive
                      ? "text-stamp-red font-bold bg-[#E8DFC9] dark:bg-neutral-800 border-l-4 border-stamp-red"
                      : "text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200/50 dark:hover:bg-neutral-800/50 hover:text-neutral-950 dark:hover:text-white"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </header>
  );
}
