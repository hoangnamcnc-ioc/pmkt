import "server-only";
import * as path from "path";
import {
  Document,
  Page,
  View,
  Text,
  StyleSheet,
  Font,
  renderToBuffer,
  type DocumentProps,
} from "@react-pdf/renderer";

// Next.js dev-server HMR re-evaluates this module on every edit to a file that
// imports it, which would re-run Font.register() and corrupt react-pdf's
// internal font store (observed as garbled/overlapping glyphs). Guard with a
// globalThis flag so registration only ever happens once per process, mirroring
// the PrismaClient singleton pattern already used in src/lib/db.ts.
const g = globalThis as unknown as { __notoSansRegistered?: boolean };
if (!g.__notoSansRegistered) {
  const FONT_DIR = path.join(process.cwd(), "src/lib/exports/pdf/fonts");
  Font.register({
    family: "NotoSans",
    fonts: [
      { src: path.join(FONT_DIR, "NotoSans-Regular.ttf"), fontWeight: "normal" },
      { src: path.join(FONT_DIR, "NotoSans-Bold.ttf"), fontWeight: "bold" },
      { src: path.join(FONT_DIR, "NotoSans-Italic.ttf"), fontStyle: "italic" },
    ],
  });
  g.__notoSansRegistered = true;
}

const ISSUE_NOTE =
  "(Kèm theo Thông tư số 58/2026/TT-BTC ngày 25 tháng 5 năm 2026 của Bộ trưởng Bộ Tài chính)";

export const styles = StyleSheet.create({
  page: {
    fontFamily: "NotoSans",
    fontSize: 9,
    padding: 28,
    color: "#111111",
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  headerLeft: {
    width: "55%",
  },
  headerRight: {
    width: "40%",
    borderWidth: 0.75,
    borderColor: "#111111",
    borderStyle: "solid",
    padding: 4,
  },
  bold: { fontWeight: "bold" },
  italic: { fontStyle: "italic" },
  small: { fontSize: 7.5 },
  center: { textAlign: "center" },
  right: { textAlign: "right" },
  title: {
    fontWeight: "bold",
    fontSize: 13,
    textAlign: "center",
    marginTop: 10,
  },
  subtitle: {
    textAlign: "center",
    marginTop: 2,
  },
  unitLine: {
    textAlign: "right",
    fontStyle: "italic",
    fontSize: 8,
    marginTop: 2,
    marginBottom: 8,
  },
  table: {
    borderWidth: 0.75,
    borderColor: "#111111",
    borderStyle: "solid",
  },
  tableRow: {
    flexDirection: "row",
  },
  tableHeaderRow: {
    flexDirection: "row",
    backgroundColor: "#eeeeee",
  },
  tableCell: {
    borderRightWidth: 0.75,
    borderRightColor: "#111111",
    borderRightStyle: "solid",
    borderTopWidth: 0.75,
    borderTopColor: "#111111",
    borderTopStyle: "solid",
    padding: 3,
  },
  tableCellLast: {
    borderTopWidth: 0.75,
    borderTopColor: "#111111",
    borderTopStyle: "solid",
    padding: 3,
  },
  signatureBlock: {
    marginTop: 24,
  },
  signatureDate: {
    textAlign: "center",
    fontStyle: "italic",
    fontSize: 8,
    marginBottom: 4,
  },
  signatureRow: {
    flexDirection: "row",
  },
  signatureCol: {
    flex: 1,
    textAlign: "center",
  },
  signatureColLabelWrap: {
    minHeight: 22,
    justifyContent: "flex-end",
  },
  signatureColLabel: {
    fontWeight: "bold",
    fontSize: 9,
  },
  signatureNote: {
    fontStyle: "italic",
    fontSize: 7.5,
    marginTop: 2,
  },
  signatureName: {
    marginTop: 40,
  },
});

export function formatDate(d: Date): string {
  return d.toLocaleDateString("vi-VN");
}

export function formatAmount(n: number): string {
  return n.toLocaleString("vi-VN");
}

/** Khối header góc trên: Đơn vị/Địa chỉ (trái) + hộp "Mẫu số ... kèm theo TT58" (phải). */
export function HeaderBlock(opts: {
  organizationName: string;
  organizationAddress: string | null;
  formCode: string;
}) {
  return (
    <View style={styles.headerRow}>
      <View style={styles.headerLeft}>
        <Text style={styles.bold}>ĐƠN VỊ: {opts.organizationName}</Text>
        <Text>Địa chỉ: {opts.organizationAddress ?? ""}</Text>
      </View>
      <View style={styles.headerRight}>
        <Text style={[styles.italic, styles.small, styles.center]}>Mẫu số {opts.formCode}</Text>
        <Text style={[styles.italic, styles.small, styles.center]}>{ISSUE_NOTE}</Text>
      </View>
    </View>
  );
}

/** Tiêu đề báo cáo (in đậm, căn giữa) + phụ đề + dòng "Đơn vị tính". */
export function TitleBlock(opts: { title: string; subtitle: string }) {
  return (
    <View>
      <Text style={styles.title}>{opts.title}</Text>
      <Text style={styles.subtitle}>{opts.subtitle}</Text>
      <Text style={styles.unitLine}>Đơn vị tính: đồng Việt Nam</Text>
    </View>
  );
}

/** Khối chữ ký 3 cột ở cuối biểu mẫu. */
export function SignatureBlock(signers: { accountant: string; legalRep: string }) {
  return (
    <View style={styles.signatureBlock}>
      <Text style={styles.signatureDate}>Ngày ...... tháng ...... năm ......</Text>
      <View style={styles.signatureRow}>
        <View style={styles.signatureCol}>
          <View style={styles.signatureColLabelWrap}>
            <Text style={styles.signatureColLabel}>NGƯỜI LẬP BIỂU</Text>
          </View>
          <Text style={styles.signatureNote}>(Ký, ghi rõ họ tên)</Text>
          <Text style={styles.signatureName}> </Text>
        </View>
        <View style={styles.signatureCol}>
          <View style={styles.signatureColLabelWrap}>
            <Text style={styles.signatureColLabel}>KẾ TOÁN TRƯỞNG{"\n"}(Phụ trách kế toán)</Text>
          </View>
          <Text style={styles.signatureNote}>(Ký, ghi rõ họ tên)</Text>
          <Text style={styles.signatureName}>{signers.accountant}</Text>
        </View>
        <View style={styles.signatureCol}>
          <View style={styles.signatureColLabelWrap}>
            <Text style={styles.signatureColLabel}>NGƯỜI ĐẠI DIỆN THEO PHÁP LUẬT</Text>
          </View>
          <Text style={styles.signatureNote}>(Ký, ghi rõ họ tên, đóng dấu)</Text>
          <Text style={styles.signatureName}>{signers.legalRep}</Text>
        </View>
      </View>
    </View>
  );
}

export type PdfLedgerColumn<T> = {
  header: string;
  /** Tỉ trọng độ rộng cột (flex), mặc định 1. */
  width?: number;
  align?: "left" | "center" | "right";
  value: (row: T) => string | number | null | undefined;
};

function cellStyle(isLast: boolean, width: number, align?: "left" | "center" | "right") {
  const base = isLast ? styles.tableCellLast : styles.tableCell;
  return [base, { flex: width }, align === "center" ? styles.center : align === "right" ? styles.right : {}];
}

/** Bảng cột tuỳ ý dùng chung cho các sổ dạng bảng phẳng (tương đương buildLedgerWorkbook bên Excel). */
export function LedgerTable<T>(opts: {
  columns: PdfLedgerColumn<T>[];
  rows: T[];
  totalsLabel?: string;
  totals?: (string | number | null | undefined)[];
}) {
  return (
    <View style={styles.table}>
      <View style={styles.tableHeaderRow}>
        {opts.columns.map((col, i) => (
          <View
            key={i}
            style={cellStyle(i === opts.columns.length - 1, col.width ?? 1, "center")}
          >
            <Text style={styles.bold}>{col.header}</Text>
          </View>
        ))}
      </View>
      {opts.rows.map((dataRow, r) => (
        <View style={styles.tableRow} key={r}>
          {opts.columns.map((col, i) => {
            const value = col.value(dataRow);
            const align = col.align ?? (typeof value === "number" ? "right" : "left");
            return (
              <View key={i} style={cellStyle(i === opts.columns.length - 1, col.width ?? 1, align)}>
                <Text>{typeof value === "number" ? formatAmount(value) : (value ?? "")}</Text>
              </View>
            );
          })}
        </View>
      ))}
      {opts.totals && (
        <View style={styles.tableRow}>
          {opts.totals.map((value, i) => {
            const isFirst = i === 0;
            const displayValue = value ?? (isFirst ? opts.totalsLabel : "") ?? "";
            const align = typeof value === "number" ? "right" : "left";
            return (
              <View key={i} style={cellStyle(i === opts.totals!.length - 1, opts.columns[i]?.width ?? 1, align)}>
                <Text style={styles.bold}>
                  {typeof displayValue === "number" ? formatAmount(displayValue) : displayValue}
                </Text>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

/** Trang A4 dùng chung cho mọi tài liệu PDF xuất ra. */
export function PdfDocument({ children }: { children: React.ReactNode }) {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {children}
      </Page>
    </Document>
  );
}

/** Cô lập lệnh gọi API render thực tế của @react-pdf/renderer vào đúng 1 hàm dùng chung. */
export function renderPdfBuffer(doc: React.ReactElement<DocumentProps>): Promise<Buffer> {
  return renderToBuffer(doc);
}
