"use client";

import { useActionState } from "react";
import {
  recordTaxPaymentAction,
  type ActionFormState,
} from "@/app/actions/revenue";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { TaxType } from "@/generated/prisma/enums";

export function RecordTaxPaymentForm({
  organizationId,
  fiscalYearId,
  taxType,
}: {
  organizationId: string;
  fiscalYearId: string;
  taxType: TaxType;
}) {
  const action = recordTaxPaymentAction.bind(null, organizationId, fiscalYearId);
  const [state, formAction, pending] = useActionState<ActionFormState, FormData>(
    action,
    undefined,
  );

  return (
    <form action={formAction} className="flex flex-wrap items-end gap-3">
      <input type="hidden" name="taxType" value={taxType} />
      <div className="space-y-2">
        <Label htmlFor="date">Ngày nộp</Label>
        <Input
          id="date"
          name="date"
          type="date"
          defaultValue={new Date().toISOString().slice(0, 10)}
          required
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="amount">Số tiền (đồng)</Label>
        <Input id="amount" name="amount" type="number" min="0" step="1" required className="w-40" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="note">Ghi chú</Label>
        <Input id="note" name="note" className="w-56" />
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Đang lưu..." : "Ghi nhận đã nộp"}
      </Button>
      {state?.error && <p className="w-full text-sm text-destructive">{state.error}</p>}
    </form>
  );
}
