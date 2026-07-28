"use client";

import { useActionState } from "react";
import {
  recordVatPaymentAction,
  recordVatRefundAction,
  type ActionFormState,
} from "@/app/actions/vat";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function VatPaymentRefundForm({
  organizationId,
  fiscalYearId,
  kind,
}: {
  organizationId: string;
  fiscalYearId: string;
  kind: "payment" | "refund";
}) {
  const actionFn = kind === "payment" ? recordVatPaymentAction : recordVatRefundAction;
  const action = actionFn.bind(null, organizationId, fiscalYearId);
  const [state, formAction, pending] = useActionState<ActionFormState, FormData>(
    action,
    undefined,
  );

  return (
    <form action={formAction} className="flex flex-wrap items-end gap-3">
      <div className="space-y-2">
        <Label htmlFor={`${kind}-date`}>Ngày</Label>
        <Input
          id={`${kind}-date`}
          name="date"
          type="date"
          defaultValue={new Date().toISOString().slice(0, 10)}
          required
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor={`${kind}-amount`}>Số tiền (đồng)</Label>
        <Input
          id={`${kind}-amount`}
          name="amount"
          type="number"
          min="0"
          step="1"
          required
          className="w-40"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor={`${kind}-note`}>Ghi chú</Label>
        <Input id={`${kind}-note`} name="note" className="w-56" />
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Đang lưu..." : kind === "payment" ? "Ghi nhận đã nộp" : "Ghi nhận đã hoàn"}
      </Button>
      {state?.error && <p className="w-full text-sm text-destructive">{state.error}</p>}
    </form>
  );
}
