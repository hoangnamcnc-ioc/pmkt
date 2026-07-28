"use client";

import { useActionState } from "react";
import {
  createRevenueEntryAction,
  type ActionFormState,
} from "@/app/actions/revenue";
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

type Category = { id: string; name: string };

export function CreateEntryForm({
  organizationId,
  fiscalYearId,
  categories,
}: {
  organizationId: string;
  fiscalYearId: string;
  categories: Category[];
}) {
  const action = createRevenueEntryAction.bind(null, organizationId, fiscalYearId);
  const [state, formAction, pending] = useActionState<ActionFormState, FormData>(
    action,
    undefined,
  );

  return (
    <form action={formAction} className="space-y-4">
      {state?.error && <p className="text-sm text-destructive">{state.error}</p>}

      <div className="space-y-2">
        <Label htmlFor="categoryId">Nhóm hàng hóa/dịch vụ/ngành nghề</Label>
        <Select name="categoryId" defaultValue={categories[0]?.id}>
          <SelectTrigger id="categoryId" className="w-full">
            <SelectValue>
              {(value: string) => categories.find((c) => c.id === value)?.name ?? value}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {categories.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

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
        {pending ? "Đang lưu..." : "Ghi nhận doanh thu"}
      </Button>
    </form>
  );
}
