"use client";

import { useActionState } from "react";
import {
  createEquityEntryAction,
  type ActionFormState,
} from "@/app/actions/equity";
import { EQUITY_ACCOUNT_LABELS } from "@/lib/labels";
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
import { EquityAccountType } from "@/generated/prisma/enums";

export function CreateEquityEntryForm({
  organizationId,
  fiscalYearId,
}: {
  organizationId: string;
  fiscalYearId: string;
}) {
  const action = createEquityEntryAction.bind(null, organizationId, fiscalYearId);
  const [state, formAction, pending] = useActionState<ActionFormState, FormData>(
    action,
    undefined,
  );

  return (
    <form action={formAction} className="space-y-4">
      {state?.error && <p className="text-sm text-destructive">{state.error}</p>}

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="accountType">Loại vốn chủ sở hữu</Label>
          <Select name="accountType" defaultValue={EquityAccountType.OWNER_CONTRIBUTION}>
            <SelectTrigger id="accountType" className="w-full">
              <SelectValue>
                {(v: EquityAccountType) => EQUITY_ACCOUNT_LABELS[v]}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {Object.values(EquityAccountType).map((t) => (
                <SelectItem key={t} value={t}>
                  {EQUITY_ACCOUNT_LABELS[t]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="kind">Loại phát sinh</Label>
          <Select name="kind" defaultValue="INCREASE">
            <SelectTrigger id="kind" className="w-full">
              <SelectValue>
                {(v: string) => (v === "INCREASE" ? "Tăng" : "Giảm")}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="INCREASE">Tăng</SelectItem>
              <SelectItem value="DECREASE">Giảm</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="docNumber">Số hiệu chứng từ</Label>
          <Input id="docNumber" name="docNumber" />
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
