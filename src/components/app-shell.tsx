"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, ChartSpline, ClipboardCheck, Home, LibraryBig, PlusCircle, UserCircle2 } from "lucide-react";
import { LogoutButton } from "@/components/logout-button";
import { APP_NAME } from "@/lib/constants";
import { cn } from "@/lib/utils";

type AppShellProps = {
  userName: string;
  children: React.ReactNode;
};

const navigation = [
  { href: "/dashboard", label: "Dashboard", icon: Home },
  { href: "/upload", label: "Create Deck", icon: PlusCircle },
  { href: "/library", label: "Library", icon: LibraryBig },
  { href: "/review", label: "Study Today", icon: BookOpen },
  { href: "/tests", label: "Tests", icon: ClipboardCheck },
  { href: "/profile", label: "Profile", icon: ChartSpline },
];

export function AppShell({ userName, children }: AppShellProps) {
  const currentPath = usePathname();

  return (
    <div className="app-shell min-h-screen px-4 py-4 sm:px-6 lg:px-8">
      <div className="mx-auto grid min-h-[calc(100vh-2rem)] max-w-7xl gap-4 lg:grid-cols-[280px_minmax(0,1fr)]">
        <aside className="glass-card rounded-[2rem] border px-5 py-6">
          <Link href="/dashboard" className="flex items-center gap-3">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-[var(--accent)] text-white shadow-lg">
              <BookOpen className="size-5" />
            </div>
            <div>
              <p className="section-title text-2xl font-semibold">{APP_NAME}</p>
              <p className="fine-print">Built for long-term retention</p>
            </div>
          </Link>

          <div className="mt-8 rounded-[1.5rem] bg-[var(--card-strong)] p-4">
            <p className="text-sm uppercase tracking-[0.24em] text-[var(--muted-foreground)]">
              Workspace
            </p>
            <p className="mt-2 text-xl font-semibold text-[var(--foreground)]">{userName}</p>
            <p className="fine-print mt-1">
              Your decks, due cards, and mastery history live here.
            </p>
          </div>

          <nav className="mt-8 space-y-2">
            {navigation.map((item) => {
              const Icon = item.icon;
              const active = currentPath === item.href || currentPath.startsWith(`${item.href}/`);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 rounded-2xl px-4 py-3 transition",
                    active
                      ? "bg-[var(--accent)] text-white shadow-lg"
                      : "bg-transparent text-[var(--foreground)] hover:bg-[var(--card-strong)]",
                  )}
                >
                  <Icon className="size-4" />
                  <span className="font-medium">{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="mt-8 rounded-[1.5rem] bg-[linear-gradient(135deg,#153c2d,#225e45)] p-5 text-white">
            <p className="text-sm uppercase tracking-[0.24em] text-white/70">Why it works</p>
            <p className="mt-3 text-lg font-semibold">Spaced repetition over short-term cramming.</p>
            <p className="mt-2 text-sm leading-6 text-white/80">
              Retainr turns a PDF into a system you can revisit, not a one-time output.
            </p>
          </div>

          <LogoutButton />
        </aside>

        <div className="glass-card rounded-[2rem] border px-5 py-5 sm:px-8">
          <header className="flex flex-col gap-4 border-b border-[var(--border)] pb-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm uppercase tracking-[0.24em] text-[var(--muted-foreground)]">
                Personal Learning Workspace
              </p>
              <h1 className="section-title mt-2 text-3xl font-semibold text-[var(--foreground)]">
                Study with memory in mind
              </h1>
            </div>
            <div className="flex items-center gap-3 rounded-2xl bg-[var(--card-strong)] px-4 py-3">
              <UserCircle2 className="size-5 text-[var(--accent)]" />
              <div>
                <p className="text-sm font-semibold">{userName}</p>
                <p className="fine-print">Local learner profile</p>
              </div>
            </div>
          </header>

          <main className="py-6">{children}</main>
        </div>
      </div>
    </div>
  );
}
