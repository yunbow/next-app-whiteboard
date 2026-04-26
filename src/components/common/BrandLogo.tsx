import Image from "next/image";
import { cn } from "@/lib/utils";

type BrandLogoProps = {
  label: string;
  showLabel?: boolean;
  className?: string;
  imageClassName?: string;
  labelClassName?: string;
};

export function BrandLogo({
  label,
  showLabel = true,
  className,
  imageClassName,
  labelClassName,
}: BrandLogoProps) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <Image
        src="/brand/whiteboard-icon.png"
        alt=""
        width={32}
        height={32}
        priority
        className={cn("h-8 w-8 rounded-lg", imageClassName)}
        aria-hidden="true"
      />
      {showLabel && (
        <span className={cn("font-bold", labelClassName)}>{label}</span>
      )}
    </span>
  );
}
