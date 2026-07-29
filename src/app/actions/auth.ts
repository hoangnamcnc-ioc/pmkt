"use server";

import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { createSession, destroySession } from "@/lib/session";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export type AuthFormState = { error: string } | undefined;

// Hash cố định để bcrypt.compare luôn chạy dù email không tồn tại — tránh lộ
// thông tin "email có tồn tại hay không" qua thời gian phản hồi (timing side-channel).
const DUMMY_PASSWORD_HASH = bcrypt.hashSync("khong-ton-tai-tai-khoan-nay", 10);

const signUpSchema = z.object({
  name: z.string().trim().min(1, "Vui lòng nhập họ tên"),
  email: z.string().trim().toLowerCase().pipe(z.email("Email không hợp lệ")),
  password: z.string().min(8, "Mật khẩu phải có ít nhất 8 ký tự"),
});

export async function signUpAction(
  _prevState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = signUpSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" };
  }

  const { name, email, password } = parsed.data;

  const ip = await getClientIp();
  if (!checkRateLimit(`signup:${ip}`, 8, 60 * 60 * 1000)) {
    return { error: "Quá nhiều yêu cầu đăng ký, vui lòng thử lại sau" };
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return { error: "Email này đã được đăng ký" };
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: { name, email, passwordHash },
  });

  await createSession({ userId: user.id });
  redirect("/to-chuc");
}

const logInSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email("Email không hợp lệ")),
  password: z.string().min(1, "Vui lòng nhập mật khẩu"),
});

export async function logInAction(
  _prevState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = logInSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" };
  }

  const { email, password } = parsed.data;

  const ip = await getClientIp();
  if (!checkRateLimit(`login:${ip}:${email}`, 10, 15 * 60 * 1000)) {
    return { error: "Quá nhiều lần đăng nhập sai, vui lòng thử lại sau" };
  }

  const user = await prisma.user.findUnique({ where: { email } });
  // Luôn chạy bcrypt.compare (kể cả khi không tìm thấy user) để thời gian phản hồi
  // không tiết lộ email có tồn tại hay không.
  const passwordMatches = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_PASSWORD_HASH);
  if (!user || !passwordMatches) {
    return { error: "Email hoặc mật khẩu không đúng" };
  }

  if (user.isLocked) {
    return { error: "Tài khoản của bạn đã bị khóa" };
  }

  await createSession({ userId: user.id });
  redirect("/to-chuc");
}

export async function logOutAction() {
  await destroySession();
  redirect("/dang-nhap");
}
