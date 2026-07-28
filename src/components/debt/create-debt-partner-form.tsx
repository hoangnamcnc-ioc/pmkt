"use client";

import { useActionState } from "react";
import { createDebtPartnerAction, type ActionFormState } from "@/app/actions/debt";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function CreateDebtPartnerForm({
  organizationId,
  fiscalYearId,
}: {
  organizationId: string;
  fiscalYearId: string;
}) {
  const action = createDebtPartnerAction.bind(null, organizationId, fiscalYearId);
  const [state, formAction, pending] = useActionState<ActionFormState, FormData>(
    action,
    undefined,
  );

  return (
    <form action={formAction} className="flex flex-wrap items-end gap-3">
      <div className="space-y-2">
        <Label htmlFor="name">Tên đối tượng công nợ</Label>
        <Input id="name" name="name" required className="w-64" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="address">Địa chỉ</Label>
        <Input id="address" name="address" className="w-64" />
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Đang thêm..." : "Thêm đối tượng"}
      </Button>
      {state?.error && <p className="w-full text-sm text-destructive">{state.error}</p>}
    </form>
  );
}
