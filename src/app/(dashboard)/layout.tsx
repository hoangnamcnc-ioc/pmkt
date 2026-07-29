import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { logOutAction } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();

  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-3">
          <Link href="/to-chuc" className="font-semibold">
            Kế toán DNSN
          </Link>
          <div className="flex items-center gap-3">
            {user.isSuperAdmin && (
              <Link href="/quan-tri" className="text-sm text-muted-foreground hover:text-foreground">
                Quản trị
              </Link>
            )}
            <span className="text-sm text-muted-foreground">{user.name}</span>
            <form action={logOutAction}>
              <Button type="submit" variant="outline" size="sm">
                Đăng xuất
              </Button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-8">
        {children}
      </main>
    </div>
  );
}
