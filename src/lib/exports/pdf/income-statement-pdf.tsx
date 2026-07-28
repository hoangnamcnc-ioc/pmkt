import "server-only";
import { View, Text, StyleSheet } from "@react-pdf/renderer";
import {
  PdfDocument,
  HeaderBlock,
  TitleBlock,
  SignatureBlock,
  renderPdfBuffer,
  formatAmount,
} from "@/lib/exports/pdf/pdf-common";
import { getSignerNames } from "@/lib/exports/excel-common";
import { getIncomeStatement } from "@/lib/financial-statements";
import { prisma } from "@/lib/db";

const styles = StyleSheet.create({
  table: { borderWidth: 0.75, borderColor: "#111111", borderStyle: "solid", marginTop: 6 },
  row: { flexDirection: "row" },
  headerRow: { flexDirection: "row", backgroundColor: "#eeeeee" },
  cellLabel: {
    flex: 4,
    borderRightWidth: 0.75,
    borderRightColor: "#111111",
    borderRightStyle: "solid",
    borderTopWidth: 0.75,
    borderTopColor: "#111111",
    borderTopStyle: "solid",
    padding: 3,
  },
  cellCode: {
    flex: 1,
    borderRightWidth: 0.75,
    borderRightColor: "#111111",
    borderRightStyle: "solid",
    borderTopWidth: 0.75,
    borderTopColor: "#111111",
    borderTopStyle: "solid",
    padding: 3,
    textAlign: "center",
  },
  cellCurrent: {
    flex: 2,
    borderRightWidth: 0.75,
    borderRightColor: "#111111",
    borderRightStyle: "solid",
    borderTopWidth: 0.75,
    borderTopColor: "#111111",
    borderTopStyle: "solid",
    padding: 3,
    textAlign: "right",
  },
  cellPrior: {
    flex: 2,
    borderTopWidth: 0.75,
    borderTopColor: "#111111",
    borderTopStyle: "solid",
    padding: 3,
    textAlign: "right",
  },
  bold: { fontWeight: "bold" },
});

function Row(opts: { label: string; code: string; current: number; prior?: number; bold?: boolean }) {
  const textStyle = opts.bold ? styles.bold : undefined;
  return (
    <View style={styles.row}>
      <View style={styles.cellLabel}>
        <Text style={textStyle}>{opts.label}</Text>
      </View>
      <View style={styles.cellCode}>
        <Text style={textStyle}>{opts.code}</Text>
      </View>
      <View style={styles.cellCurrent}>
        <Text style={textStyle}>{formatAmount(opts.current)}</Text>
      </View>
      <View style={styles.cellPrior}>
        <Text style={textStyle}>{formatAmount(opts.prior ?? 0)}</Text>
      </View>
    </View>
  );
}

export async function buildIncomeStatementPdf(
  organizationId: string,
  fiscalYearId: string,
): Promise<Buffer> {
  const [fiscalYear, income, signers, organization] = await Promise.all([
    prisma.fiscalYear.findUniqueOrThrow({ where: { id: fiscalYearId } }),
    getIncomeStatement(fiscalYearId),
    getSignerNames(organizationId),
    prisma.organization.findUniqueOrThrow({ where: { id: organizationId } }),
  ]);

  const priorLabel = income.priorPeriodLabel ? `Năm trước (${income.priorPeriodLabel})` : "Năm trước";

  const doc = (
    <PdfDocument>
      <HeaderBlock
        organizationName={organization.name}
        organizationAddress={organization.address}
        formCode="B02-DNSN"
      />
      <TitleBlock title="BÁO CÁO KẾT QUẢ HOẠT ĐỘNG KINH DOANH" subtitle={`Năm ${fiscalYear.label}`} />
      <View style={styles.table}>
        <View style={styles.headerRow}>
          <View style={styles.cellLabel}>
            <Text style={styles.bold}>Chỉ tiêu</Text>
          </View>
          <View style={styles.cellCode}>
            <Text style={styles.bold}>Mã số</Text>
          </View>
          <View style={styles.cellCurrent}>
            <Text style={styles.bold}>Năm nay</Text>
          </View>
          <View style={styles.cellPrior}>
            <Text style={styles.bold}>{priorLabel}</Text>
          </View>
        </View>
        <Row
          label="Doanh thu và thu nhập thuần"
          code="01"
          current={income.current.revenue}
          prior={income.prior?.revenue}
        />
        <Row
          label="Các khoản chi phí"
          code="02"
          current={income.current.expenses}
          prior={income.prior?.expenses}
        />
        <Row
          label="Lợi nhuận kế toán trước thuế TNDN"
          code="03"
          current={income.current.profitBeforeTax}
          prior={income.prior?.profitBeforeTax}
          bold
        />
        <Row
          label="Chi phí thuế TNDN"
          code="10"
          current={income.current.citExpense}
          prior={income.prior?.citExpense}
        />
        <Row
          label="Lợi nhuận sau thuế TNDN"
          code="20"
          current={income.current.profitAfterTax}
          prior={income.prior?.profitAfterTax}
          bold
        />
      </View>
      <SignatureBlock accountant={signers.accountant} legalRep={signers.legalRep} />
    </PdfDocument>
  );

  return renderPdfBuffer(doc);
}
