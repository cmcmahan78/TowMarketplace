import { ResetPasswordForm } from "@/components/PasswordForms";
export const metadata = { title: "Choose a new password", robots: { index: false } };
export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token = "" } = await searchParams;
  return <div className="px-4"><ResetPasswordForm token={token} /></div>;
}
