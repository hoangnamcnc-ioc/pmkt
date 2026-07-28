"use client";

import { useActionState } from "react";
import { createDebtEntryAction, type ActionFormState } from "@/app/actions/debt";
import type { DebtEntryKind } from "@/lib/debt-constants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const KIND_LABELS: Record<DebtEntryKind, string> = {
  RECEIVABLE_INCREASE: "Phát sinh nợ phải thu",
  RECEIVABLE_COLLECTED: "Đã thu nợ phải thu",
  PAYABLE_INCREASE: "Phát sinh nợ phải trả",
  PAYABLE_PAID: "Đã trả nợ phải trả",
};

export function CreateDebtEntryForm({
  organizationId,
  fiscalYearId,
  partnerId,
}: {
  organizationId: string;
  fiscalYearId: string;
  partnerId: string;
}) {
  const action = createDebtEntryAction.bind(null, organizationId, fiscalYearId, partnerId);
  const [state, formAction, pending] = useActionState<ActionFormState, FormData>(
    action,
    undefined,
  );

  return (
    <form action={formAction} className="space-y-4">
      {state?.error && <p className="text-sm text-destructive">{state.error}</p>}

      <div className="space-y-2">
        <Label htmlFor="kind">Loại phát sinh</Label>
        <Select name="kind" defaultValue="RECEIVABLE_INCREASE">
          <SelectTrigger id="kind" className="w-full">
            <SelectValue>{(v: DebtEntryKind) => KIND_LABELS[v]}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(KIND_LABELS) as DebtEntryKind[]).map((k) => (
              <SelectItem key={k} value={k}>
                {KIND_LABELS[k]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="docNumber">Số hiệu chứng từ</Label>
          <Input id="docNumber" name="docNumber" required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="docDate">Ngày</Label>
          <Input
            id="docDate"
            name="docDate"
            type="date"
            defaultValue={new Date().toISOString().slice(0, 10)}
            required
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Diễn giải</Label>
        <Input id="description" name="description" required />
      </div>

      <div className="space-y-2">
        <Label htmlFor="amount">Số tiền (đồng)</Label>
        <Input id="amount" name="amount" type="number" min="0" step="1" required />
      </div>

      <Button type="submit" disabled={pending}>
        {pending ? "Đang lưu..." : "Ghi nhận"}
      </Button>
    </form>
  );
}
