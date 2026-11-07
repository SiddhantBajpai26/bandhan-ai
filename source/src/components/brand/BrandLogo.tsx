import logo from "@/assets/bandhan-logo.png";
import icon from "@/assets/bandhan-icon.png";
import { cn } from "@/lib/utils";

type Variant = "english" | "icon";

/** Bandhan AI logo, taken directly from the brand artwork the user supplied. */
export function BrandLogo({ variant = "english", light, className }: { variant?: Variant; light?: boolean | undefined; className?: string | undefined }) {
  if (variant === "icon") return <img src={icon} alt="Bandhan AI" width={156} height={146} className={cn("h-9 w-auto rounded-lg", className)} />;
  return (
    <span className={cn("inline-flex items-center", light && "rounded-xl bg-background px-3 py-1.5", className)}>
      <img src={logo} alt="Bandhan AI" width={1130} height={374} className="h-12 w-auto" />
    </span>
  );
}
