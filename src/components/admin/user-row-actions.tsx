"use client";

import { useActionState } from "react";
import {
  toggleUserLockAction,
  deleteUserAction,
  type ActionFormState,
} from "@/app/actions/admin";
import { Button } from "@/components/ui/button";

export function UserRowActions({
  userId,
  isLocked,
}: {
  userId: string;
  isLocked: boolean;
}) {
  const [lockState, lockFormAction, lockPending] = useActionState<ActionFormState, FormData>(
    toggleUserLockAction.bind(null, userId),
    undefined,
  );
  const [deleteState, deleteFormAction, deletePending] = useActionState<ActionFormState, FormData>(
    deleteUserAction.bind(null, userId),
    undefined,
  );

  return (
    <div className="space-y-1">
      <div className="flex gap-2">
        <form action={lockFormAction}>
          <Button type="submit" variant="outline" size="sm" disabled={lockPending}>
            {isLocked ? "Mở khóa" : "Khóa"}
          </Button>
        </form>
        <form
          action={deleteFormAction}
          onSubmit={(e) => {
            if (!confirm("Xóa vĩnh viễn tài khoản này? Không thể hoàn tác.")) {
              e.preventDefault();
            }
          }}
        >
          <Button type="submit" variant="destructive" size="sm" disabled={deletePending}>
            Xóa
          </Button>
        </form>
      </div>
      {lockState?.error && <p className="text-sm text-destructive">{lockState.error}</p>}
      {deleteState?.error && <p className="text-sm text-destructive">{deleteState.error}</p>}
    </div>
  );
}
