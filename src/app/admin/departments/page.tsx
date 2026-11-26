import { prisma } from "@/lib/db";
import { requirePageUser } from "@/lib/auth";
import { Card, CardHeader, PageHeader } from "@/components/ui";
import { DepartmentsManager } from "./departments-manager";
import { SetupTabs } from "@/components/setup-tabs";

export const metadata = { title: "Departments" };

export const dynamic = "force-dynamic";

export default async function DepartmentsPage() {
  const user = await requirePageUser("ADMIN");
  const deps = await prisma.department.findMany({
    where: { organizationId: user.organizationId },
    include: { _count: { select: { officers: true } } },
    orderBy: { name: "asc" },
  });
  return (
    <div className="space-y-6">
      <SetupTabs />
      <PageHeader title="Departments" description="Offices that officers and staff belong to." />
      <Card>
        <CardHeader title={`${deps.length} department${deps.length === 1 ? "" : "s"}`} />
        <DepartmentsManager deps={deps.map((d) => ({ id: d.id, name: d.name, description: d.description, officers: d._count.officers }))} />
      </Card>
    </div>
  );
}
