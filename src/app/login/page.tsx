import AuthForm from "@/components/AuthForm";
export const metadata = { title: "Log in" };
export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const sp = await searchParams;
  return <div className="px-4"><AuthForm mode="login" next={sp.next} error={sp.error} /></div>;
}
