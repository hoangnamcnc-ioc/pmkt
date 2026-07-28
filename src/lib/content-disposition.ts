/**
 * Header HTTP chỉ chấp nhận ISO-8859-1 (ByteString) — tên file có dấu tiếng Việt
 * (vd "Gạch ốp lát") gây lỗi nếu đặt trực tiếp vào Content-Disposition. Dùng
 * cú pháp RFC 5987 (filename*=UTF-8''...) kèm tên dự phòng an toàn ASCII.
 */
export function buildAttachmentDisposition(filename: string): string {
  const asciiFallback = filename
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .replace(/[^\x20-\x7E]/g, "_")
    // "\" và """ có ý nghĩa đặc biệt trong tham số filename="..." (quoted-string, RFC 6266) —
    // không escape sẽ cho phép giá trị người dùng nhập (tên đối tác, vật tư...) phá vỡ header.
    .replace(/[\\"]/g, "_");
  return `attachment; filename="${asciiFallback}"; filename*=UTF-8''${encodeURIComponent(filename)}`;
}
