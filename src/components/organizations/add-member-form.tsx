"use client";

import { useActionState } from "react";
import { addMemberAction, type ActionFormState } from "@/app/actions/organizations";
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

const ROLE_OPTIONS = [
  { value: "ACCOUNTANT", label: "Kế toán" },
  { value: "LEGAL_REP", label: "Người đại diện theo pháp luật" },
  { value: "VIEWER", label: "Chỉ xem" },
  { value: "OWNER", label: "Chủ sở hữu" },
];

export function AddMemberForm({ organizationId }: { organizationId: string }) {
  const action = addMemberAction.bind(null, organizationId);
  const [state, formAction, pending] = useActionState<ActionFormState, FormData>(
    action,
    undefined,
  );

  return (
    <form action={formAction} className="flex flex-wrap items-end gap-3">
      <div className="space-y-2">
        <Label htmlFor="email">Email thành viên</Label>
        <Input id="email" name="email" type="email" required className="w-56" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="role">Vai trò</Label>
        <Select name="role" defaultValue="ACCOUNTANT">
          <SelectTrigger id="role" className="w-56">
            <SelectValue>
              {(value: string) =>
                ROLE_OPTIONS.find((r) => r.value === value)?.label ?? value
              }
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {ROLE_OPTIONS.map((r) => (
              <SelectItem key={r.value} value={r.value}>
                {r.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Đang thêm..." : "Thêm thành viên"}
      </Button>
      {state?.error && (
        <p className="w-full text-sm text-destructive">{state.error}</p>
      )}
    </form>
  );
}
