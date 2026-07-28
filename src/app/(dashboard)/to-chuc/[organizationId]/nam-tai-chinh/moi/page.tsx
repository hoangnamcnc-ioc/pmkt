import { requireMembership } from "@/lib/auth";
import { CreateFiscalYearForm } from "@/components/fiscal-years/create-fiscal-year-form";

export default async function CreateFiscalYearPage({
  params,
}: {
  params: Promise<{ organizationId: string }>;
}) {
  const { organizationId } = await params;
  await requireMembership(organizationId);

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <h1 className="text-2xl font-semibold">Tạo năm tài chính mới</h1>
      <CreateFiscalYearForm organizationId={organizationId} />
    </div>
  );
}
