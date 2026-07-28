import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { SignUpForm } from "@/components/auth/signup-form";

export default async function SignUpPage() {
  const user = await getCurrentUser();
  if (user) redirect("/to-chuc");

  return <SignUpForm />;
}
