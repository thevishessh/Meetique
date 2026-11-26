"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { cx } from "./ui";

export type NavItem = { href: string; label: string; /** other pages that sit under this tab */ also?: string[] };

export function NavLinks({ items }: { items: NavItem[] }) {
  const path = usePathname();
  const under = (base: string) => path === base || path.startsWith(base + "/");
  return (
    <nav className="-mx-2.5 flex sm:-mx-3" aria-label="Main">
      {items.map((i) => {
        const active = i.href === path || (i.href !== "/admin" && i.href !== "/officer" && under(i.href)) || !!i.also?.some(under);
        return (
          <Link
            key={i.href}
            href={i.href}
            aria-current={active ? "page" : undefined}
            className={cx(
              "whitespace-nowrap border-b-2 px-2.5 py-3 text-sm font-semibold sm:px-3 sm:text-md transition-colors duration-[var(--dur-micro)]",
              active ? "border-ink text-ink" : "border-transparent text-muted hover:border-rule hover:text-ink",
            )}
          >
            {i.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function LogoutButton() {
  const router = useRouter();
  return (
    <button
      type="button"
      className="btn btn--ghost btn--sm"
      onClick={async () => {
        await fetch("/api/auth/logout", { method: "POST" });
        router.replace("/login");
        router.refresh();
      }}
    >
      Sign out
    </button>
  );
}

/** Re-fetches server data periodically (live queue) */
export function AutoRefresh({ seconds = 15 }: { seconds?: number }) {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(() => router.refresh(), seconds * 1000);
    return () => clearInterval(t);
  }, [router, seconds]);
  return null;
}
