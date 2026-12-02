import AuthForm from "@/components/AuthForm";
export const metadata = { title: "Create an account" };
export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  return <div className="px-4"><AuthForm mode="signup" next={(await searchParams).next} /></div>;
}
