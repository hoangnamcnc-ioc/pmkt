"use client";

import { useActionState } from "react";
import {
  createInventoryVoucherAction,
  type ActionFormState,
} from "@/app/actions/inventory";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { InventoryVoucherType } from "@/generated/prisma/enums";

export function CreateInventoryVoucherForm({
  organizationId,
  fiscalYearId,
  inventoryItemId,
  type,
  unit,
}: {
  organizationId: string;
  fiscalYearId: string;
  inventoryItemId: string;
  type: InventoryVoucherType;
  unit: string;
}) {
  const action = createInventoryVoucherAction.bind(
    null,
    organizationId,
    fiscalYearId,
    inventoryItemId,
    type,
  );
  const [state, formAction, pending] = useActionState<ActionFormState, FormData>(
    action,
    undefined,
  );
  const isIn = type === InventoryVoucherType.IN;

  return (
    <form action={formAction} className="space-y-4">
      {state?.error && <p className="text-sm text-destructive">{state.error}</p>}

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
        <Label htmlFor={`${type}-quantity`}>Số lượng ({unit})</Label>
        <Input
          id={`${type}-quantity`}
          name="quantity"
          type="number"
          min="0"
          step="any"
          required
        />
      </div>

      {isIn && (
        <div className="space-y-2">
          <Label htmlFor={`${type}-unitCost`}>Đơn giá (đồng)</Label>
          <Input
            id={`${type}-unitCost`}
            name="unitCost"
            type="number"
            min="0"
            step="any"
            required
          />
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor={`${type}-note`}>Ghi chú</Label>
        <Input id={`${type}-note`} name="note" />
      </div>

      <Button type="submit" disabled={pending}>
        {pending ? "Đang lưu..." : isIn ? "Lập phiếu nhập kho" : "Lập phiếu xuất kho"}
      </Button>
    </form>
  );
}
