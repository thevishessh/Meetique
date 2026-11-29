import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { requireApiUser } from "@/lib/auth";
import { fail, handle, ok, readJson } from "@/lib/api";
import { workingHoursSchema } from "@/lib/validation";
import { resolveOfficer } from "@/lib/scope";
import { hmToMinutes } from "@/lib/time";

export const GET = handle(async (req: NextRequest) => {
  const user = await requireApiUser("ADMIN", "OFFICER");
  const officer = await resolveOfficer(user, req.nextUrl.searchParams.get("officerId"));
  const [hours, blocks] = await Promise.all([
    prisma.workingHour.findMany({ where: { officerId: officer.id }, orderBy: { weekday: "asc" } }),
    prisma.availabilityBlock.findMany({ where: { officerId: officer.id, endAt: { gt: new Date() } }, orderBy: { startAt: "asc" } }),
  ]);
  return ok({ officer, hours, blocks });
});

/** POST /api/availability — replace weekly working hours (+ optional slot settings) */
export const POST = handle(async (req: Request) => {
  const user = await requireApiUser("ADMIN", "OFFICER");
  const d = workingHoursSchema.parse(await readJson(req));
  const officer = await resolveOfficer(user, d.officerId);

  const DAY = ["", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  for (const day of d.days.filter((x) => x.enabled)) {
    const s = hmToMinutes(day.startTime), e = hmToMinutes(day.endTime);
    if (e <= s) return fail(422, "VALIDATION", `${DAY[day.weekday]}: the end time (${day.endTime}) must be after the start time (${day.startTime}).`);
  }
  /** A break only matters when it falls inside the meeting hours; anything else (half filled, outside the hours) is simply dropped */
  const breakOf = (x: (typeof d.days)[number]) => {
    if (!x.breakStart || !x.breakEnd) return { breakStart: null, breakEnd: null };
    const s = hmToMinutes(x.startTime), e = hmToMinutes(x.endTime), bs = hmToMinutes(x.breakStart), be = hmToMinutes(x.breakEnd);
    return be > bs && bs > s && be < e ? { breakStart: x.breakStart, breakEnd: x.breakEnd } : { breakStart: null, breakEnd: null };
  };

  await prisma.$transaction([
    prisma.workingHour.deleteMany({ where: { officerId: officer.id } }),
    prisma.workingHour.createMany({
      data: d.days
        .filter((x) => x.enabled)
        .map((x) => ({ officerId: officer.id, weekday: x.weekday, startTime: x.startTime, endTime: x.endTime, ...breakOf(x) })),
    }),
    ...(d.settings
      ? [prisma.officerProfile.update({ where: { id: officer.id }, data: { ...d.settings, maxPerDay: d.settings.maxPerDay ?? null, maxDurationMin: Math.max(d.settings.maxDurationMin, d.settings.slotDurationMin) } })]
      : []),
  ]);
  return ok({ ok: true });
});
