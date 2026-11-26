"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "./ui";

const TABS = [
  { href: "/admin/settings", label: "Campus details" },
  { href: "/admin/departments", label: "Departments" },
  { href: "/admin/holidays", label: "Holidays" },
  { href: "/reception", label: "Reception desk" },
];

/** The admin's rarely used pages, grouped under one "Setup" tab */
export function SetupTabs() {
  const path = usePathname();
  return (
    <nav aria-label="Setup" className="mb-8 flex flex-wrap gap-2">
      {TABS.map((t) => (
        <Link key={t.href} href={t.href} aria-current={path === t.href ? "page" : undefined} className={cx("btn btn--sm", path === t.href && "btn--primary")}>
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
