import "server-only";
import ExcelJS from "exceljs";
import {
  writeHeaderBlock,
  writeTitleBlock,
  writeSignatureBlock,
  setStandardColumnWidths,
  getSignerNames,
} from "@/lib/exports/excel-common";
import { getFinancialPosition } from "@/lib/financial-statements";
import { prisma } from "@/lib/db";

function addRow(
  sheet: ExcelJS.Worksheet,
  row: number,
  label: string,
  code: string,
  current: number,
  prior: number | undefined,
  bold = false,
) {
  sheet.getCell(`A${row}`).value = label;
  sheet.getCell(`B${row}`).value = code;
  sheet.getCell(`B${row}`).alignment = { horizontal: "center" };
  sheet.getCell(`C${row}`).value = current;
  sheet.getCell(`C${row}`).numFmt = "#,##0";
  sheet.getCell(`D${row}`).value = prior ?? 0;
  sheet.getCell(`D${row}`).numFmt = "#,##0";
  if (bold) {
    ["A", "B", "C", "D"].forEach((col) => {
      sheet.getCell(`${col}${row}`).font = { bold: true };
    });
  }
}

export async function buildFinancialPositionWorkbook(
  organizationId: string,
  fiscalYearId: string,
): Promise<ExcelJS.Buffer> {
  const [fiscalYear, position, signers] = await Promise.all([
    prisma.fiscalYear.findUniqueOrThrow({ where: { id: fiscalYearId } }),
    getFinancialPosition(fiscalYearId),
    getSignerNames(organizationId),
  ]);
  const organization = await prisma.organization.findUniqueOrThrow({
    where: { id: organizationId },
  });

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("B01-DNSN");
  setStandardColumnWidths(sheet);

  writeHeaderBlock(sheet, {
    organizationName: organization.name,
    organizationAddress: organization.address,
    formCode: "B01-DNSN",
  });

  let row = writeTitleBlock(
    sheet,
    5,
    "BÁO CÁO TÌNH HÌNH TÀI CHÍNH",
    `Tại ngày ${fiscalYear.endDate.toLocaleDateString("vi-VN")}`,
  );

  sheet.getCell(`A${row}`).value = "TÀI SẢN";
  sheet.getCell(`B${row}`).value = "Mã số";
  sheet.getCell(`C${row}`).value = "Số cuối năm";
  sheet.getCell(`D${row}`).value = "Số đầu năm";
  ["A", "B", "C", "D"].forEach((col) => {
    sheet.getCell(`${col}${row}`).font = { bold: true };
    sheet.getCell(`${col}${row}`).alignment = { horizontal: "center", wrapText: true };
  });
  row += 1;

  addRow(sheet, row++, "Tiền", "110", position.current.cash, position.prior?.cash);
  addRow(
    sheet,
    row++,
    "Các khoản nợ phải thu",
    "120",
    position.current.receivables,
    position.prior?.receivables,
  );
  addRow(
    sheet,
    row++,
    "Hàng tồn kho",
    "130",
    position.current.inventory,
    position.prior?.inventory,
  );
  addRow(
    sheet,
    row++,
    "Tài sản cố định",
    "140",
    position.current.fixedAssets,
    position.prior?.fixedAssets,
  );
  addRow(
    sheet,
    row++,
    "Tài sản khác",
    "150",
    position.current.otherAssets,
    position.prior?.otherAssets,
  );
  addRow(
    sheet,
    row++,
    "TỔNG CỘNG TÀI SẢN",
    "200",
    position.current.totalAssets,
    position.prior?.totalAssets,
    true,
  );

  row += 1;
  sheet.getCell(`A${row}`).value = "NGUỒN VỐN";
  sheet.getCell(`B${row}`).value = "Mã số";
  sheet.getCell(`C${row}`).value = "Số cuối năm";
  sheet.getCell(`D${row}`).value = "Số đầu năm";
  ["A", "B", "C", "D"].forEach((col) => {
    sheet.getCell(`${col}${row}`).font = { bold: true };
    sheet.getCell(`${col}${row}`).alignment = { horizontal: "center", wrapText: true };
  });
  row += 1;

  addRow(
    sheet,
    row++,
    "Các khoản nợ phải trả",
    "310",
    position.current.payables,
    position.prior?.payables,
  );
  addRow(
    sheet,
    row++,
    "Thuế và các khoản phải nộp Nhà nước",
    "320",
    position.current.taxesPayable,
    position.prior?.taxesPayable,
  );
  addRow(
    sheet,
    row++,
    "Nợ phải trả",
    "300",
    position.current.totalLiabilities,
    position.prior?.totalLiabilities,
    true,
  );
  addRow(
    sheet,
    row++,
    "Vốn đầu tư của chủ sở hữu",
    "410",
    position.current.ownerContribution,
    position.prior?.ownerContribution,
  );
  addRow(
    sheet,
    row++,
    "Lợi nhuận sau thuế chưa phân phối",
    "420",
    position.current.retainedEarnings,
    position.prior?.retainedEarnings,
  );
  addRow(
    sheet,
    row++,
    "Các quỹ thuộc vốn chủ sở hữu",
    "430",
    position.current.funds,
    position.prior?.funds,
  );
  addRow(
    sheet,
    row++,
    "Vốn chủ sở hữu",
    "400",
    position.current.totalEquity,
    position.prior?.totalEquity,
    true,
  );
  addRow(
    sheet,
    row++,
    "TỔNG CỘNG NGUỒN VỐN",
    "500",
    position.current.totalCapitalSources,
    position.prior?.totalCapitalSources,
    true,
  );

  row += 2;
  writeSignatureBlock(sheet, row, signers);

  return workbook.xlsx.writeBuffer();
}
