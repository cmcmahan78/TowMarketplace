import AuthForm from "@/components/AuthForm";
export const metadata = { title: "Log in" };
export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  return <div className="px-4"><AuthForm mode="login" next={(await searchParams).next} /></div>;
}
