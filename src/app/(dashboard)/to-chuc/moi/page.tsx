import { CreateOrganizationForm } from "@/components/organizations/create-organization-form";

export default function CreateOrganizationPage() {
  return (
    <div className="mx-auto max-w-lg space-y-6">
      <h1 className="text-2xl font-semibold">Tạo tổ chức mới</h1>
      <CreateOrganizationForm />
    </div>
  );
}
