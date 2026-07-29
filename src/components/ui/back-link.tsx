import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export function BackLink({ href, label = "Quay lại" }: { href: string; label?: string }) {
  return (
    <Button variant="ghost" size="sm" nativeButton={false} render={<Link href={href} />}>
      <ArrowLeft />
      {label}
    </Button>
  );
}
