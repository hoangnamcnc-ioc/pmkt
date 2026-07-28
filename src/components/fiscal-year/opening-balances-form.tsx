"use client";

import { useActionState } from "react";
import {
  setFiscalYearOpeningBalancesAction,
  type ActionFormState,
} from "@/app/actions/organizations";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function OpeningBalancesForm({
  organizationId,
  fiscalYearId,
  defaultVatPayable,
  defaultCitPayable,
  allowNegativeVat,
}: {
  organizationId: string;
  fiscalYearId: string;
  defaultVatPayable: number;
  defaultCitPayable: number;
  allowNegativeVat: boolean;
}) {
  const action = setFiscalYearOpeningBalancesAction.bind(null, organizationId, fiscalYearId);
  const [state, formAction, pending] = useActionState<ActionFormState, FormData>(
    action,
    undefined,
  );

  return (
    <form action={formAction} className="flex flex-wrap items-end gap-3">
      <div className="space-y-2">
        <Label htmlFor="openingVatPayable">
          Số dư đầu kỳ thuế GTGT (đồng){allowNegativeVat ? " — có thể âm nếu còn được khấu trừ/hoàn" : ""}
        </Label>
        <Input
          id="openingVatPayable"
          name="openingVatPayable"
          type="number"
          min={allowNegativeVat ? undefined : "0"}
          step="1"
          defaultValue={defaultVatPayable}
          className="w-56"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="openingCitPayable">Số dư đầu kỳ thuế TNDN (đồng)</Label>
        <Input
          id="openingCitPayable"
          name="openingCitPayable"
          type="number"
          min="0"
          step="1"
          defaultValue={defaultCitPayable}
          className="w-56"
        />
      </div>
      <Button type="submit" variant="outline" disabled={pending}>
        {pending ? "Đang lưu..." : "Cập nhật số dư đầu kỳ"}
      </Button>
      {state?.error && <p className="w-full text-sm text-destructive">{state.error}</p>}
    </form>
  );
}
