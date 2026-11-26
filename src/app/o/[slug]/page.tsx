import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getUser } from "@/lib/auth";
import { PUBLIC_BOOKING } from "@/lib/config";
import { OfficerList } from "./officer-list";

export const metadata = { title: "Book a meeting" };

export const dynamic = "force-dynamic";

export default async function OrgPortal({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const org = await prisma.organization.findUnique({ where: { slug }, select: { id: true } });
  if (!org) notFound();
  const me = await getUser();
  const officers = await prisma.officerProfile.findMany({
    where: { organizationId: org.id, isBookable: true, user: { isActive: true }, ...(me ? { NOT: { userId: me.id } } : {}) },
    include: { user: { select: { name: true } }, department: { select: { name: true } } },
    orderBy: { user: { name: "asc" } },
  });

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div>
        <h1 className="text-display text-ink">{PUBLIC_BOOKING ? "Book an appointment" : "Who do you want to meet?"}</h1>
        <p className="mt-3 text-md text-ink-2">Tap an office, pick a time, and you get a QR slip to show at the desk.</p>
      </div>
      <OfficerList
        slug={slug}
        officers={officers.map((o) => ({
          id: o.id,
          name: o.user.name,
          role: [o.designation, o.department?.name].filter(Boolean).join(", "),
          location: o.location,
          approval: o.requiresApproval,
        }))}
      />
    </div>
  );
}
