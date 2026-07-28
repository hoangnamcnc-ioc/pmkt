"use client";

import { useActionState } from "react";
import {
  createVatTransactionAction,
  type ActionFormState,
} from "@/app/actions/vat";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { VatDirection } from "@/generated/prisma/enums";

export function CreateVatTransactionForm({
  organizationId,
  fiscalYearId,
  direction,
}: {
  organizationId: string;
  fiscalYearId: string;
  direction: VatDirection;
}) {
  const action = createVatTransactionAction.bind(
    null,
    organizationId,
    fiscalYearId,
    direction,
  );
  const [state, formAction, pending] = useActionState<ActionFormState, FormData>(
    action,
    undefined,
  );
  const isInput = direction === VatDirection.INPUT;

  return (
    <form action={formAction} className="space-y-4">
      {state?.error && <p className="text-sm text-destructive">{state.error}</p>}

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor={`${direction}-docNumber`}>Số hiệu hóa đơn</Label>
          <Input id={`${direction}-docNumber`} name="docNumber" required />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`${direction}-docDate`}>Ngày</Label>
          <Input
            id={`${direction}-docDate`}
            name="docDate"
            type="date"
            defaultValue={new Date().toISOString().slice(0, 10)}
            required
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor={`${direction}-description`}>Diễn giải</Label>
        <Input id={`${direction}-description`} name="description" required />
      </div>

      <div className="space-y-2">
        <Label htmlFor={`${direction}-vatAmount`}>Số thuế GTGT (đồng)</Label>
        <Input
          id={`${direction}-vatAmount`}
          name="vatAmount"
          type="number"
          min="0"
          step="1"
          required
        />
      </div>

      <Button type="submit" disabled={pending}>
        {pending
          ? "Đang lưu..."
          : isInput
            ? "Ghi thuế GTGT đầu vào"
            : "Ghi thuế GTGT đầu ra"}
      </Button>
    </form>
  );
}
