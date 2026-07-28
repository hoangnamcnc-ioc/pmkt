const DIGITS = [
  "không",
  "một",
  "hai",
  "ba",
  "bốn",
  "năm",
  "sáu",
  "bảy",
  "tám",
  "chín",
];

const SCALES = ["", "nghìn", "triệu", "tỷ", "nghìn tỷ", "triệu tỷ", "tỷ tỷ"];

/** Đọc một nhóm 3 chữ số (0-999). `isLeadingGroup` = nhóm có nghĩa cao nhất của
 * toàn bộ số — chỉ nhóm này được phép bỏ "trăm" khi hàng trăm bằng 0. */
function readGroup(value: number, isLeadingGroup: boolean): string {
  const hundred = Math.floor(value / 100);
  const remainder = value % 100;
  const ten = Math.floor(remainder / 10);
  const unit = remainder % 10;
  const words: string[] = [];

  if (!isLeadingGroup || hundred > 0) {
    words.push(hundred > 0 ? DIGITS[hundred] : "không", "trăm");
  }

  if (ten === 0) {
    if (unit > 0) {
      if (words.length > 0) words.push("linh");
      words.push(DIGITS[unit]);
    }
  } else if (ten === 1) {
    words.push("mười");
    // "mười một" — không đọc "mốt" ở hàng chục = 1 (khác hàng chục >= 2, vd "hai mươi mốt").
    if (unit === 5) words.push("lăm");
    else if (unit > 0) words.push(DIGITS[unit]);
  } else {
    words.push(DIGITS[ten], "mươi");
    if (unit === 1) words.push("mốt");
    else if (unit === 5) words.push("lăm");
    else if (unit > 0) words.push(DIGITS[unit]);
  }

  return words.join(" ");
}

/** Đọc số tiền (đồng Việt Nam, số nguyên) thành chữ, dùng cho Phiếu thu/Phiếu chi. */
export function amountToVietnameseWords(amount: number | bigint): string {
  let value = typeof amount === "bigint" ? amount : Math.round(amount);
  const isNegative = value < 0;
  if (isNegative) value = typeof value === "bigint" ? -value : -value;

  if (value === 0 || value === 0n) return "Không đồng";

  let remaining = typeof value === "bigint" ? value : BigInt(Math.trunc(value));
  const groups: number[] = [];
  while (remaining > 0n) {
    groups.unshift(Number(remaining % 1000n));
    remaining = remaining / 1000n;
  }

  const parts: string[] = [];
  groups.forEach((group, index) => {
    if (group === 0) return;
    const isLeading = index === 0;
    const scaleIndex = groups.length - 1 - index;
    const groupWords = readGroup(group, isLeading);
    parts.push(scaleIndex > 0 ? `${groupWords} ${SCALES[scaleIndex]}` : groupWords);
  });

  const sentence = parts.join(" ");
  const capitalized = sentence.charAt(0).toUpperCase() + sentence.slice(1);
  return `${isNegative ? "Âm " : ""}${capitalized} đồng`;
}
