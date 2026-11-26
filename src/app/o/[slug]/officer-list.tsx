"use client";
import Link from "next/link";
import { useState } from "react";
import { Empty } from "@/components/ui";

export type OfficerItem = { id: string; name: string; role: string; location: string | null; approval: boolean };

/** One search box and one list: type a name, office or designation, tap the person */
export function OfficerList({ slug, officers }: { slug: string; officers: OfficerItem[] }) {
  const [q, setQ] = useState("");
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = officers.filter((o) => words.every((w) => `${o.name} ${o.role} ${o.location ?? ""}`.toLowerCase().includes(w)));

  return (
    <div className="space-y-4">
      {officers.length > 6 && (
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search, e.g. Registrar, Exam, Hostel"
          aria-label="Search offices"
          className="field w-full"
        />
      )}
      {shown.length ? (
        <ul className="ruled">
          {shown.map((o) => (
            <li key={o.id}>
              <Link href={`/o/${slug}/${o.id}`} className="group flex items-center justify-between gap-4 py-4">
                <span className="min-w-0">
                  <span className="block text-lg font-semibold text-ink">{o.name}</span>
                  <span className="block text-sm text-muted">
                    {o.role}
                    {o.location ? ` · ${o.location}` : ""}
                  </span>
                  {o.approval && <span className="mt-1 block text-xs text-ink-2">Approves each request</span>}
                </span>
                <span className="btn btn--sm shrink-0 group-hover:border-ink">Book</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <Empty title={officers.length ? "No office matches your search" : "No officers are taking bookings right now."}>{officers.length ? "Try a shorter word." : "Please check back later."}</Empty>
      )}
    </div>
  );
}
