"use client";

import { useActionState, useState } from "react";
import {
  createRevenueExpenseEntryAction,
  type ActionFormState,
} from "@/app/actions/revenue-expense";
import { EXPENSE_CATEGORY_LABELS } from "@/lib/labels";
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
import { ExpenseCategory, RevenueExpenseEntryType } from "@/generated/prisma/enums";

export function CreateRevenueExpenseEntryForm({
  organizationId,
  fiscalYearId,
}: {
  organizationId: string;
  fiscalYearId: string;
}) {
  const action = createRevenueExpenseEntryAction.bind(null, organizationId, fiscalYearId);
  const [state, formAction, pending] = useActionState<ActionFormState, FormData>(
    action,
    undefined,
  );
  const [type, setType] = useState<RevenueExpenseEntryType>(RevenueExpenseEntryType.REVENUE);

  return (
    <form action={formAction} className="space-y-4">
      {state?.error && <p className="text-sm text-destructive">{state.error}</p>}

      <div className="space-y-2">
        <Label htmlFor="type">Loại</Label>
        <Select
          name="type"
          value={type}
          onValueChange={(v) => setType(v as RevenueExpenseEntryType)}
        >
          <SelectTrigger id="type" className="w-full">
            <SelectValue>
              {(v: RevenueExpenseEntryType) =>
                v === RevenueExpenseEntryType.REVENUE ? "Doanh thu, thu nhập" : "Chi phí"
              }
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={RevenueExpenseEntryType.REVENUE}>Doanh thu, thu nhập</SelectItem>
            <SelectItem value={RevenueExpenseEntryType.EXPENSE}>Chi phí</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {type === RevenueExpenseEntryType.EXPENSE && (
        <div className="space-y-2">
          <Label htmlFor="expenseCategory">Nhóm chi phí</Label>
          <Select name="expenseCategory" defaultValue={ExpenseCategory.MATERIALS}>
            <SelectTrigger id="expenseCategory" className="w-full">
              <SelectValue>
                {(v: ExpenseCategory) => EXPENSE_CATEGORY_LABELS[v]}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {Object.values(ExpenseCategory).map((c) => (
                <SelectItem key={c} value={c}>
                  {EXPENSE_CATEGORY_LABELS[c]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="docNumber">Số hiệu hóa đơn/chứng từ</Label>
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
