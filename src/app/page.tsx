import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { LPHeader, LPFooter, LandingContent } from "@/components/landing";

export default async function LandingPage() {
  const session = await auth();

  // ログイン済みユーザーは /boards にリダイレクト
  if (session) {
    redirect("/boards");
  }

  return (
    <div className="flex flex-col min-h-screen">
      <LPHeader />
      <LandingContent />
      <LPFooter />
    </div>
  );
}
