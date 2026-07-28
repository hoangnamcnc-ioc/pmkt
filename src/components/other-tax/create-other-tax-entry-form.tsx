"use client";

import { useActionState } from "react";
import {
  createOtherTaxEntryAction,
  type ActionFormState,
} from "@/app/actions/other-tax";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function CreateOtherTaxEntryForm({
  organizationId,
  fiscalYearId,
}: {
  organizationId: string;
  fiscalYearId: string;
}) {
  const action = createOtherTaxEntryAction.bind(null, organizationId, fiscalYearId);
  const [state, formAction, pending] = useActionState<ActionFormState, FormData>(
    action,
    undefined,
  );

  return (
    <form action={formAction} className="space-y-4">
      {state?.error && <p className="text-sm text-destructive">{state.error}</p>}

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="date">Ngày</Label>
          <Input
            id="date"
            name="date"
            type="date"
            defaultValue={new Date().toISOString().slice(0, 10)}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="taxLabel">Loại thuế</Label>
          <Input
            id="taxLabel"
            name="taxLabel"
            required
            placeholder="Thuế xuất khẩu, tài nguyên,..."
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="taxBase">Căn cứ tính thuế (nếu có)</Label>
          <Input id="taxBase" name="taxBase" type="number" min="0" step="1" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="amount">Số thuế phát sinh (đồng)</Label>
          <Input id="amount" name="amount" type="number" min="0" step="1" required />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="note">Ghi chú</Label>
        <Input id="note" name="note" />
      </div>

      <Button type="submit" disabled={pending}>
        {pending ? "Đang lưu..." : "Ghi nhận"}
      </Button>
    </form>
  );
}
