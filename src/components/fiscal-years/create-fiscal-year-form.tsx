"use client";

import { useActionState, useState } from "react";
import {
  createFiscalYearAction,
  type ActionFormState,
} from "@/app/actions/organizations";
import {
  resolveAccountingCase,
  VAT_METHOD_LABELS,
  CIT_METHOD_LABELS,
} from "@/lib/accounting-case";
import { CitMethod, VatMethod } from "@/generated/prisma/enums";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const currentYear = new Date().getFullYear();

export function CreateFiscalYearForm({
  organizationId,
}: {
  organizationId: string;
}) {
  const action = createFiscalYearAction.bind(null, organizationId);
  const [state, formAction, pending] = useActionState<ActionFormState, FormData>(
    action,
    undefined,
  );

  const [vatMethod, setVatMethod] = useState<VatMethod>(VatMethod.PERCENT_REVENUE);
  const [citMethod, setCitMethod] = useState<CitMethod>(CitMethod.PERCENT_REVENUE);

  const caseConfig = resolveAccountingCase(vatMethod, citMethod);
  const ledgerForms = [
    caseConfig.revenueLedgerForm,
    caseConfig.requiresRevenueExpenseLedger && "S2b-DNSN",
    caseConfig.requiresInventoryLedger && "S2c-DNSN",
    caseConfig.requiresCashLedger && "S2d-DNSN",
    caseConfig.requiresVatObligationLedger && "S3b-DNSN",
  ].filter((v, i, arr): v is string => typeof v === "string" && arr.indexOf(v) === i);

  return (
    <Card>
      <form action={formAction}>
        <CardContent className="space-y-6 pt-6">
          {state?.error && (
            <p className="text-sm text-destructive">{state.error}</p>
          )}

          <div className="space-y-2">
            <Label htmlFor="label">Tên năm tài chính</Label>
            <Input id="label" name="label" defaultValue={String(currentYear)} required />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="startDate">Ngày bắt đầu</Label>
              <Input
                id="startDate"
                name="startDate"
                type="date"
                defaultValue={`${currentYear}-01-01`}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="endDate">Ngày kết thúc</Label>
              <Input
                id="endDate"
                name="endDate"
                type="date"
                defaultValue={`${currentYear}-12-31`}
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="vatMethod">Phương pháp nộp thuế GTGT</Label>
            <Select
              name="vatMethod"
              value={vatMethod}
              onValueChange={(v) => setVatMethod(v as VatMethod)}
            >
              <SelectTrigger id="vatMethod">
                <SelectValue>
                  {(value: VatMethod) => VAT_METHOD_LABELS[value]}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {Object.values(VatMethod).map((m) => (
                  <SelectItem key={m} value={m}>
                    {VAT_METHOD_LABELS[m]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="citMethod">Phương pháp nộp thuế TNDN</Label>
            <Select
              name="citMethod"
              value={citMethod}
              onValueChange={(v) => setCitMethod(v as CitMethod)}
            >
              <SelectTrigger id="citMethod">
                <SelectValue>
                  {(value: CitMethod) => CIT_METHOD_LABELS[value]}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {Object.values(CitMethod).map((m) => (
                  <SelectItem key={m} value={m}>
                    {CIT_METHOD_LABELS[m]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="rounded-md border bg-muted/40 p-4 space-y-2">
            <p className="text-sm font-medium">
              Trường hợp áp dụng: {caseConfig.label} — {caseConfig.description}
            </p>
            <div className="flex flex-wrap gap-2">
              {ledgerForms.map((f) => (
                <Badge key={f} variant="secondary">
                  {f}
                </Badge>
              ))}
            </div>
            <p className="text-sm text-muted-foreground">
              {caseConfig.financialStatementsRequired
                ? "Bắt buộc lập và nộp báo cáo tài chính (B01-DNSN, B02-DNSN)."
                : "Không bắt buộc nộp báo cáo tài chính cho cơ quan nhà nước."}
            </p>
          </div>
        </CardContent>
        <CardFooter>
          <Button type="submit" disabled={pending}>
            {pending ? "Đang tạo..." : "Tạo năm tài chính"}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
