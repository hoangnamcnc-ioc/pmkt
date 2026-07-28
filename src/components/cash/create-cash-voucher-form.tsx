"use client";

import { useActionState } from "react";
import {
  createCashVoucherAction,
  type ActionFormState,
} from "@/app/actions/cash-vouchers";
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
import { CashAccount, CashVoucherType } from "@/generated/prisma/enums";

const ACCOUNT_LABELS: Record<CashAccount, string> = {
  [CashAccount.CASH]: "Tiền mặt",
  [CashAccount.BANK]: "Tiền gửi không kỳ hạn",
};

export function CreateCashVoucherForm({
  organizationId,
  fiscalYearId,
  type,
}: {
  organizationId: string;
  fiscalYearId: string;
  type: CashVoucherType;
}) {
  const action = createCashVoucherAction.bind(null, organizationId, fiscalYearId, type);
  const [state, formAction, pending] = useActionState<ActionFormState, FormData>(
    action,
    undefined,
  );
  const isReceipt = type === CashVoucherType.RECEIPT;

  return (
    <form action={formAction} className="space-y-4">
      {state?.error && <p className="text-sm text-destructive">{state.error}</p>}

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor={`${type}-date`}>Ngày</Label>
          <Input
            id={`${type}-date`}
            name="date"
            type="date"
            defaultValue={new Date().toISOString().slice(0, 10)}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`${type}-account`}>Loại tiền</Label>
          <Select name="account" defaultValue={CashAccount.CASH}>
            <SelectTrigger id={`${type}-account`} className="w-full">
              <SelectValue>{(v: CashAccount) => ACCOUNT_LABELS[v]}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {Object.values(CashAccount).map((a) => (
                <SelectItem key={a} value={a}>
                  {ACCOUNT_LABELS[a]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor={`${type}-counterparty`}>
          {isReceipt ? "Họ tên, đơn vị nộp tiền" : "Họ tên, đơn vị nhận tiền"}
        </Label>
        <Input id={`${type}-counterparty`} name="counterparty" required />
      </div>

      <div className="space-y-2">
        <Label htmlFor={`${type}-reason`}>{isReceipt ? "Lý do nộp" : "Lý do chi"}</Label>
        <Input id={`${type}-reason`} name="reason" required />
      </div>

      <div className="space-y-2">
        <Label htmlFor={`${type}-amount`}>Số tiền (đồng)</Label>
        <Input
          id={`${type}-amount`}
          name="amount"
          type="number"
          min="0"
          step="1"
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor={`${type}-note`}>Ghi chú</Label>
        <Input id={`${type}-note`} name="note" />
      </div>

      <Button type="submit" disabled={pending}>
        {pending ? "Đang lưu..." : isReceipt ? "Lập phiếu thu" : "Lập phiếu chi"}
      </Button>
    </form>
  );
}
