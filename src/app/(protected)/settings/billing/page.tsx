import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { BackLink } from "@/components/common/BackLink";
import { BillingContent } from "@/features/billing/components/BillingContent";

export const metadata = { title: "サブスクリプション" };

export default async function BillingPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      plan: true,
      stripeSubscriptionStatus: true,
    },
  });

  if (!user) redirect("/login");

  return (
    <div className="pb-8">
      <BackLink href="/settings" label="設定に戻る" />
      <h1 className="text-2xl font-bold mb-6">サブスクリプション</h1>
      <BillingContent
        currentPlan={user.plan}
        stripeSubscriptionStatus={user.stripeSubscriptionStatus}
      />
    </div>
  );
}
