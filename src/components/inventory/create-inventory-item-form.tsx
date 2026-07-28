"use client";

import { useActionState } from "react";
import {
  createInventoryItemAction,
  type ActionFormState,
} from "@/app/actions/inventory";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function CreateInventoryItemForm({
  organizationId,
  fiscalYearId,
}: {
  organizationId: string;
  fiscalYearId: string;
}) {
  const action = createInventoryItemAction.bind(null, organizationId, fiscalYearId);
  const [state, formAction, pending] = useActionState<ActionFormState, FormData>(
    action,
    undefined,
  );

  return (
    <form action={formAction} className="flex flex-wrap items-end gap-3">
      <div className="space-y-2">
        <Label htmlFor="name">Tên vật tư/hàng hóa</Label>
        <Input id="name" name="name" required className="w-56" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="unit">Đơn vị tính</Label>
        <Input id="unit" name="unit" required className="w-32" placeholder="cái, kg, m..." />
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Đang thêm..." : "Thêm vật tư"}
      </Button>
      {state?.error && <p className="w-full text-sm text-destructive">{state.error}</p>}
    </form>
  );
}
