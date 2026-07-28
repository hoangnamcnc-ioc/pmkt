"use client";

import { useActionState } from "react";
import {
  createFixedAssetAction,
  type ActionFormState,
} from "@/app/actions/fixed-assets";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function CreateFixedAssetForm({
  organizationId,
  fiscalYearId,
}: {
  organizationId: string;
  fiscalYearId: string;
}) {
  const action = createFixedAssetAction.bind(null, organizationId, fiscalYearId);
  const [state, formAction, pending] = useActionState<ActionFormState, FormData>(
    action,
    undefined,
  );

  return (
    <form action={formAction} className="flex flex-wrap items-end gap-3">
      <div className="space-y-2">
        <Label htmlFor="name">Tên tài sản</Label>
        <Input id="name" name="name" required className="w-56" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="putIntoUseDate">Ngày đưa vào sử dụng</Label>
        <Input
          id="putIntoUseDate"
          name="putIntoUseDate"
          type="date"
          defaultValue={new Date().toISOString().slice(0, 10)}
          required
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="originalCost">Nguyên giá (đồng)</Label>
        <Input
          id="originalCost"
          name="originalCost"
          type="number"
          min="0"
          step="1"
          required
          className="w-40"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="annualDepreciationRatePercent">Tỷ lệ khấu hao/năm (%)</Label>
        <Input
          id="annualDepreciationRatePercent"
          name="annualDepreciationRatePercent"
          type="number"
          min="0"
          max="100"
          step="0.01"
          required
          className="w-32"
        />
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Đang thêm..." : "Thêm tài sản"}
      </Button>
      {state?.error && <p className="w-full text-sm text-destructive">{state.error}</p>}
    </form>
  );
}
