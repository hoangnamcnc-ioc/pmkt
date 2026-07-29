import { CreateOrganizationForm } from "@/components/organizations/create-organization-form";
import { BackLink } from "@/components/ui/back-link";

export default function CreateOrganizationPage() {
  return (
    <div className="mx-auto max-w-lg space-y-6">
      <BackLink href="/to-chuc" />
      <h1 className="text-2xl font-semibold">Tạo tổ chức mới</h1>
      <CreateOrganizationForm />
    </div>
  );
}
