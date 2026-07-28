"use client";

import { useActionState } from "react";
import {
  setEquityOpeningBalanceAction,
  type ActionFormState,
} from "@/app/actions/equity";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { EquityAccountType } from "@/generated/prisma/enums";

export function EquityOpeningBalanceForm({
  organizationId,
  fiscalYearId,
  accountType,
  label,
  defaultAmount,
}: {
  organizationId: string;
  fiscalYearId: string;
  accountType: EquityAccountType;
  label: string;
  defaultAmount: number;
}) {
  const action = setEquityOpeningBalanceAction.bind(null, organizationId, fiscalYearId);
  const [state, formAction, pending] = useActionState<ActionFormState, FormData>(
    action,
    undefined,
  );

  return (
    <form action={formAction} className="flex flex-wrap items-end gap-3">
      <input type="hidden" name="accountType" value={accountType} />
      <div className="space-y-2">
        <Label htmlFor={`${accountType}-amount`}>{label}</Label>
        <Input
          id={`${accountType}-amount`}
          name="amount"
          type="number"
          min="0"
          step="1"
          defaultValue={defaultAmount}
          className="w-48"
        />
      </div>
      <Button type="submit" variant="outline" size="sm" disabled={pending}>
        {pending ? "Đang lưu..." : "Cập nhật"}
      </Button>
      {state?.error && <p className="w-full text-sm text-destructive">{state.error}</p>}
    </form>
  );
}
