import "dotenv/config";
import { execSync } from "node:child_process";

// Local `prisma dev` server doesn't support the migration engine used by
// `prisma migrate deploy` (chỉ dùng được `prisma db push` cho schema cục bộ —
// xem ghi chú dự án). Chỉ chạy migrate deploy khi DATABASE_URL trỏ tới DB thật
// (Vercel production/preview), bỏ qua khi build cục bộ.
const url = process.env.DATABASE_URL ?? "";
const isLocal = url.includes("localhost") || url.includes("127.0.0.1");

if (isLocal) {
  console.log("DATABASE_URL cục bộ — bỏ qua `prisma migrate deploy` (dùng `prisma db push` để đồng bộ schema local).");
} else {
  execSync("npx prisma migrate deploy", { stdio: "inherit" });
}
