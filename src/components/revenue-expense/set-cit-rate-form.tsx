"use client";

import { useActionState } from "react";
import { setCitRateAction, type ActionFormState } from "@/app/actions/revenue-expense";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function SetCitRateForm({
  organizationId,
  fiscalYearId,
  currentRate,
}: {
  organizationId: string;
  fiscalYearId: string;
  currentRate: number;
}) {
  const action = setCitRateAction.bind(null, organizationId, fiscalYearId);
  const [state, formAction, pending] = useActionState<ActionFormState, FormData>(
    action,
    undefined,
  );

  return (
    <form action={formAction} className="flex flex-wrap items-end gap-3">
      <div className="space-y-2">
        <Label htmlFor="citRatePercent">Thuế suất TNDN áp dụng cho năm tài chính (%)</Label>
        <Input
          id="citRatePercent"
          name="citRatePercent"
          type="number"
          min="0"
          max="100"
          step="0.01"
          defaultValue={currentRate}
          className="w-40"
        />
      </div>
      <Button type="submit" variant="outline" disabled={pending}>
        {pending ? "Đang lưu..." : "Cập nhật thuế suất"}
      </Button>
      {state?.error && <p className="w-full text-sm text-destructive">{state.error}</p>}
    </form>
  );
}
