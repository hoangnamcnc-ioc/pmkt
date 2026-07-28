"use client";

import { useActionState } from "react";
import {
  createRevenueCategoryAction,
  type ActionFormState,
} from "@/app/actions/revenue";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function CreateCategoryForm({
  organizationId,
  fiscalYearId,
  showVatRate,
  showCitRate,
}: {
  organizationId: string;
  fiscalYearId: string;
  showVatRate: boolean;
  showCitRate: boolean;
}) {
  const action = createRevenueCategoryAction.bind(null, organizationId, fiscalYearId);
  const [state, formAction, pending] = useActionState<ActionFormState, FormData>(
    action,
    undefined,
  );

  return (
    <form action={formAction} className="flex flex-wrap items-end gap-3">
      <div className="space-y-2">
        <Label htmlFor="name">Tên nhóm hàng hóa/dịch vụ/ngành nghề</Label>
        <Input id="name" name="name" required className="w-64" />
      </div>
      {showVatRate && (
        <div className="space-y-2">
          <Label htmlFor="vatRatePercent">% thuế GTGT</Label>
          <Input
            id="vatRatePercent"
            name="vatRatePercent"
            type="number"
            step="0.01"
            min="0"
            max="100"
            className="w-32"
          />
        </div>
      )}
      {showCitRate && (
        <div className="space-y-2">
          <Label htmlFor="citRatePercent">% thuế TNDN</Label>
          <Input
            id="citRatePercent"
            name="citRatePercent"
            type="number"
            step="0.01"
            min="0"
            max="100"
            className="w-32"
          />
        </div>
      )}
      <Button type="submit" disabled={pending}>
        {pending ? "Đang thêm..." : "Thêm nhóm"}
      </Button>
      {state?.error && <p className="w-full text-sm text-destructive">{state.error}</p>}
    </form>
  );
}
