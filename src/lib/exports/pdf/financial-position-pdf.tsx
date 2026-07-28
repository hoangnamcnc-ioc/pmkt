import "server-only";
import { View, Text, StyleSheet } from "@react-pdf/renderer";
import {
  PdfDocument,
  HeaderBlock,
  TitleBlock,
  SignatureBlock,
  renderPdfBuffer,
  formatAmount,
  formatDate,
} from "@/lib/exports/pdf/pdf-common";
import { getSignerNames } from "@/lib/exports/excel-common";
import { getFinancialPosition } from "@/lib/financial-statements";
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
  sectionGap: { marginTop: 8 },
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

function HeaderRow() {
  return (
    <View style={styles.headerRow}>
      <View style={styles.cellLabel}>
        <Text style={styles.bold}>TÀI SẢN / NGUỒN VỐN</Text>
      </View>
      <View style={styles.cellCode}>
        <Text style={styles.bold}>Mã số</Text>
      </View>
      <View style={styles.cellCurrent}>
        <Text style={styles.bold}>Số cuối năm</Text>
      </View>
      <View style={styles.cellPrior}>
        <Text style={styles.bold}>Số đầu năm</Text>
      </View>
    </View>
  );
}

export async function buildFinancialPositionPdf(
  organizationId: string,
  fiscalYearId: string,
): Promise<Buffer> {
  const [fiscalYear, position, signers, organization] = await Promise.all([
    prisma.fiscalYear.findUniqueOrThrow({ where: { id: fiscalYearId } }),
    getFinancialPosition(fiscalYearId),
    getSignerNames(organizationId),
    prisma.organization.findUniqueOrThrow({ where: { id: organizationId } }),
  ]);

  const doc = (
    <PdfDocument>
      <HeaderBlock
        organizationName={organization.name}
        organizationAddress={organization.address}
        formCode="B01-DNSN"
      />
      <TitleBlock
        title="BÁO CÁO TÌNH HÌNH TÀI CHÍNH"
        subtitle={`Tại ngày ${formatDate(fiscalYear.endDate)}`}
      />
      <View style={styles.table}>
        <HeaderRow />
        <Row label="Tiền" code="110" current={position.current.cash} prior={position.prior?.cash} />
        <Row
          label="Các khoản nợ phải thu"
          code="120"
          current={position.current.receivables}
          prior={position.prior?.receivables}
        />
        <Row
          label="Hàng tồn kho"
          code="130"
          current={position.current.inventory}
          prior={position.prior?.inventory}
        />
        <Row
          label="Tài sản cố định"
          code="140"
          current={position.current.fixedAssets}
          prior={position.prior?.fixedAssets}
        />
        <Row
          label="Tài sản khác"
          code="150"
          current={position.current.otherAssets}
          prior={position.prior?.otherAssets}
        />
        <Row
          label="TỔNG CỘNG TÀI SẢN"
          code="200"
          current={position.current.totalAssets}
          prior={position.prior?.totalAssets}
          bold
        />
      </View>
      <View style={[styles.table, styles.sectionGap]}>
        <HeaderRow />
        <Row
          label="Các khoản nợ phải trả"
          code="310"
          current={position.current.payables}
          prior={position.prior?.payables}
        />
        <Row
          label="Thuế và các khoản phải nộp Nhà nước"
          code="320"
          current={position.current.taxesPayable}
          prior={position.prior?.taxesPayable}
        />
        <Row
          label="Nợ phải trả"
          code="300"
          current={position.current.totalLiabilities}
          prior={position.prior?.totalLiabilities}
          bold
        />
        <Row
          label="Vốn đầu tư của chủ sở hữu"
          code="410"
          current={position.current.ownerContribution}
          prior={position.prior?.ownerContribution}
        />
        <Row
          label="Lợi nhuận sau thuế chưa phân phối"
          code="420"
          current={position.current.retainedEarnings}
          prior={position.prior?.retainedEarnings}
        />
        <Row
          label="Các quỹ thuộc vốn chủ sở hữu"
          code="430"
          current={position.current.funds}
          prior={position.prior?.funds}
        />
        <Row
          label="Vốn chủ sở hữu"
          code="400"
          current={position.current.totalEquity}
          prior={position.prior?.totalEquity}
          bold
        />
        <Row
          label="TỔNG CỘNG NGUỒN VỐN"
          code="500"
          current={position.current.totalCapitalSources}
          prior={position.prior?.totalCapitalSources}
          bold
        />
      </View>
      <SignatureBlock accountant={signers.accountant} legalRep={signers.legalRep} />
    </PdfDocument>
  );

  return renderPdfBuffer(doc);
}
