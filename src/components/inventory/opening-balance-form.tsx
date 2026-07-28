"use client";

import { useActionState } from "react";
import {
  setInventoryOpeningBalanceAction,
  type ActionFormState,
} from "@/app/actions/inventory";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function OpeningBalanceForm({
  organizationId,
  fiscalYearId,
  inventoryItemId,
  defaultQuantity,
  defaultUnitCost,
}: {
  organizationId: string;
  fiscalYearId: string;
  inventoryItemId: string;
  defaultQuantity: number;
  defaultUnitCost: number;
}) {
  const action = setInventoryOpeningBalanceAction.bind(
    null,
    organizationId,
    fiscalYearId,
    inventoryItemId,
  );
  const [state, formAction, pending] = useActionState<ActionFormState, FormData>(
    action,
    undefined,
  );

  return (
    <form action={formAction} className="flex flex-wrap items-end gap-3">
      <div className="space-y-2">
        <Label htmlFor="quantity">Số lượng tồn đầu kỳ</Label>
        <Input
          id="quantity"
          name="quantity"
          type="number"
          min="0"
          step="any"
          defaultValue={defaultQuantity}
          className="w-40"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="unitCost">Đơn giá đầu kỳ (đồng)</Label>
        <Input
          id="unitCost"
          name="unitCost"
          type="number"
          min="0"
          step="any"
          defaultValue={defaultUnitCost}
          className="w-40"
        />
      </div>
      <Button type="submit" variant="outline" disabled={pending}>
        {pending ? "Đang lưu..." : "Cập nhật số dư đầu kỳ"}
      </Button>
      {state?.error && <p className="w-full text-sm text-destructive">{state.error}</p>}
    </form>
  );
}
