export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-1 items-center justify-center bg-muted/30 px-4 py-12">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center">
          <h1 className="text-lg font-semibold">Kế toán DNSN</h1>
          <p className="text-sm text-muted-foreground">
            Phần mềm kế toán cho doanh nghiệp siêu nhỏ
          </p>
        </div>
        {children}
      </div>
    </div>
  );
}
