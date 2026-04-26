import { cn } from "@/lib/utils";

type Plan = "FREE" | "BASIC" | "PREMIUM";

const PLAN_BADGE_COLORS: Record<Plan, string> = {
  FREE: "bg-muted text-muted-foreground",
  BASIC: "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300",
  PREMIUM: "bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300",
};

type Props = {
  plan: Plan;
  className?: string;
};

export function PlanBadge({ plan, className }: Props) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-1.5 py-0 text-[10px] font-semibold uppercase tracking-wide",
        PLAN_BADGE_COLORS[plan],
        className,
      )}
    >
      {plan}
    </span>
  );
}
