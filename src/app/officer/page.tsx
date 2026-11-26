import Link from "next/link";
import { prisma } from "@/lib/db";
import { requirePageUser } from "@/lib/auth";
import { dayBounds, fmtDate, fmtLongDate, fmtRange, localDateOf, todayIn } from "@/lib/time";
import { ACTIVE_STATUSES, nextActions } from "@/lib/status";
import { apptInclude, ResponseBadge, type ApptRow } from "@/components/appointment-table";
import { StatusActions } from "@/components/status-actions";
import { NotesEditor } from "@/components/notes-editor";
import { AutoRefresh } from "@/components/nav-client";
import { Badge, ButtonLink, Card, CardHeader, Empty, PageHeader, StatusBadge } from "@/components/ui";
import type { AppointmentStatus } from "@/generated/prisma/enums";

export const metadata = { title: "Today" };

export const dynamic = "force-dynamic";

type Row = ApptRow & { notes: string | null };

/**
 * The officer's day on one screen, top to bottom:
 * requests to approve (only if any) → who is with you now → who is next → finished (folded away).
 * Each person has one clear button; rarely used ones sit behind "More".
 */
export default async function OfficerToday() {
  const user = await requirePageUser("OFFICER");
  const tz = user.org.timezone;
  const today = todayIn(tz);
  const { start, end } = dayBounds(today, tz);
  const [rows, pending, attending]: [Row[], Row[], { id: string; startAt: Date; endAt: Date; manageCode: string; officer: { user: { name: string } } }[]] = await Promise.all([
    prisma.appointment.findMany({
      where: { officerId: user.officerId!, startAt: { gte: start, lt: end }, status: { not: "PENDING" } },
      include: apptInclude,
      orderBy: { startAt: "asc" },
    }),
    prisma.appointment.findMany({
      where: { officerId: user.officerId!, status: "PENDING", startAt: { gte: new Date() } },
      include: apptInclude,
      orderBy: { startAt: "asc" },
    }),
    // Meetings this officer has to attend elsewhere (e.g. called by the VC)
    prisma.appointment.findMany({
      where: { visitor: { userId: user.id }, status: { in: ACTIVE_STATUSES }, endAt: { gt: new Date() } },
      select: { id: true, startAt: true, endAt: true, manageCode: true, officer: { select: { user: { select: { name: true } } } } },
      orderBy: { startAt: "asc" },
      take: 5,
    }),
  ]);
  const current = rows.filter((r) => r.status === "IN_PROGRESS");
  const next = rows.filter((r) => ["CHECKED_IN", "WAITING", "BOOKED"].includes(r.status));
  // People who have arrived go first, then the rest in time order
  next.sort((a, b) => Number(b.status !== "BOOKED") - Number(a.status !== "BOOKED") || a.startAt.getTime() - b.startAt.getTime());
  const done = rows.filter((r) => ["COMPLETED", "CANCELLED", "NO_SHOW", "DECLINED"].includes(r.status));

  const split = (r: Row, main: AppointmentStatus[]) => {
    const all = nextActions(r.status, "OFFICER");
    return { actions: all.filter((s) => main.includes(s)), more: all.filter((s) => !main.includes(s)) };
  };

  const Person = ({ r, big, showDate, children }: { r: Row; big?: boolean; showDate?: boolean; children?: React.ReactNode }) => (
    <li className={`space-y-2 px-5 ${big ? "py-6" : "py-4"}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className={`font-semibold text-ink ${big ? "text-xl" : "text-lg"}`}>{r.visitor.name}</div>
          <div className="text-sm text-muted">
            {showDate && localDateOf(r.startAt, tz) !== today ? `${fmtDate(r.startAt, tz)}, ` : ""}
            <span className="num">{fmtRange(r.startAt, r.endAt, tz)}</span>
            {r.visitor.user?.jobTitle ? ` · ${r.visitor.user.jobTitle}` : ""}
            {r.visitor.user?.employeeId ? ` · ${r.visitor.user.employeeId}` : r.referenceNo ? ` · ${r.referenceNo}` : ""}
            {r.visitor.phone ? ` · ${r.visitor.phone}` : ""}
          </div>
        </div>
        <StatusBadge status={r.status} />
      </div>
      {(r.source === "WALK_IN" || r.kind === "IMMEDIATE") && (
        <div className="flex flex-wrap gap-1">
          {r.source === "WALK_IN" && <Badge tone="amber">Walk-in</Badge>}
          {r.kind === "IMMEDIATE" && <Badge tone="rose">Called by you</Badge>}
          <ResponseBadge r={r} />
        </div>
      )}
      {r.purpose && <div className="text-md text-ink-2">“{r.purpose}”</div>}
      {children}
    </li>
  );

  return (
    <div className="space-y-8">
      <AutoRefresh seconds={15} />
      <PageHeader title="Today" description={fmtLongDate(new Date(), tz)} />

      {pending.length > 0 && (
        <Card className="ring-ink">
          <CardHeader title={`Please approve or decline (${pending.length})`} description="They get an alert as soon as you choose." />
          <ul className="divide-y divide-rule">
            {pending.map((r) => (
              <Person key={r.id} r={r} showDate>
                <StatusActions id={r.id} actions={["BOOKED", "DECLINED"]} />
              </Person>
            ))}
          </ul>
        </Card>
      )}

      <Card>
        <CardHeader title="With you now" />
        {current.length ? (
          <ul className="divide-y divide-rule">
            {current.map((r) => (
              <Person key={r.id} r={r} big>
                {r.notes && <div className="whitespace-pre-line rounded-[10px] bg-paper-2 px-3 py-2 text-sm text-ink-2"><b>Notes:</b> {r.notes}</div>}
                <NotesEditor id={r.id} initial={r.notes} />
                <StatusActions id={r.id} actions={["COMPLETED"]} size="md" />
              </Person>
            ))}
          </ul>
        ) : (
          <Empty title="No one is with you right now">{next.length ? "Press “Start meeting” next to the person you want to see." : "Nobody is booked for the rest of today."}</Empty>
        )}
      </Card>

      <Card>
        <CardHeader title={next.length ? `Next (${next.length})` : "Next"} />
        {next.length ? (
          <ul className="divide-y divide-rule">
            {next.map((r) => (
              <Person key={r.id} r={r}>
                <StatusActions id={r.id} {...split(r, ["IN_PROGRESS"])} />
              </Person>
            ))}
          </ul>
        ) : (
          <Empty title="No one else today" />
        )}
      </Card>

      {attending.length > 0 && (
        <Card>
          <CardHeader title="Meetings you have to attend" action={<Link href="/me" className="link text-sm">See all</Link>} />
          <ul className="divide-y divide-rule">
            {attending.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-4">
                <span>
                  <span className="font-semibold text-ink">With {a.officer.user.name}</span>
                  <span className="block text-sm text-muted">{localDateOf(a.startAt, tz) === today ? "Today" : fmtDate(a.startAt, tz)}, {fmtRange(a.startAt, a.endAt, tz)}</span>
                </span>
                <Link href={`/a/${a.manageCode}`} className="link text-sm">QR slip</Link>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {done.length > 0 && (
        <details className="group">
          <summary className="cursor-pointer select-none border-b border-ink px-5 pb-3 pt-1 font-semibold text-ink">
            Finished today ({done.length}) <span className="text-sm font-normal text-muted group-open:hidden">· tap to see and add notes</span>
          </summary>
          <ul className="divide-y divide-rule">
            {done.map((r) => (
              <Person key={r.id} r={r}>
                {r.notes && <div className="whitespace-pre-line rounded-[10px] bg-paper-2 px-3 py-2 text-sm text-ink-2"><b>Notes:</b> {r.notes}</div>}
                {r.status === "COMPLETED" && <NotesEditor id={r.id} initial={r.notes} />}
              </Person>
            ))}
          </ul>
        </details>
      )}

      <div className="flex flex-wrap gap-3">
        {user.canSummon && <ButtonLink href="/officer/summon" variant="secondary">Call someone now</ButtonLink>}
        <ButtonLink href={`/o/${user.org.slug}`} variant="secondary">Book a meeting with another office</ButtonLink>
        <ButtonLink href="/officer/availability" variant="ghost">Change my timings</ButtonLink>
      </div>
    </div>
  );
}
