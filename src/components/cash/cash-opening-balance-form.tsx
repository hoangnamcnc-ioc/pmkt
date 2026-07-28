"use client";

import { useActionState } from "react";
import {
  setCashOpeningBalanceAction,
  type ActionFormState,
} from "@/app/actions/cash-vouchers";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CashAccount } from "@/generated/prisma/enums";

export function CashOpeningBalanceForm({
  organizationId,
  fiscalYearId,
  account,
  label,
  defaultAmount,
}: {
  organizationId: string;
  fiscalYearId: string;
  account: CashAccount;
  label: string;
  defaultAmount: number;
}) {
  const action = setCashOpeningBalanceAction.bind(null, organizationId, fiscalYearId);
  const [state, formAction, pending] = useActionState<ActionFormState, FormData>(
    action,
    undefined,
  );

  return (
    <form action={formAction} className="flex flex-wrap items-end gap-3">
      <input type="hidden" name="account" value={account} />
      <div className="space-y-2">
        <Label htmlFor={`${account}-opening-amount`}>{label}</Label>
        <Input
          id={`${account}-opening-amount`}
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
