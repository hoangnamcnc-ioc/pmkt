import { notFound } from "next/navigation";
import { requireFiscalYear } from "@/lib/fiscal-year";
import { CreateRevenueExpenseEntryForm } from "@/components/revenue-expense/create-revenue-expense-entry-form";
import { Card, CardContent } from "@/components/ui/card";

export default async function CreateRevenueExpenseEntryPage({
  params,
}: {
  params: Promise<{ organizationId: string; fiscalYearId: string }>;
}) {
  const { organizationId, fiscalYearId } = await params;
  const { caseConfig } = await requireFiscalYear(organizationId, fiscalYearId);

  if (!caseConfig.requiresRevenueExpenseLedger) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <h1 className="text-2xl font-semibold">Ghi nhận doanh thu/chi phí</h1>
      <Card>
        <CardContent className="pt-6">
          <CreateRevenueExpenseEntryForm
            organizationId={organizationId}
            fiscalYearId={fiscalYearId}
          />
        </CardContent>
      </Card>
    </div>
  );
}
