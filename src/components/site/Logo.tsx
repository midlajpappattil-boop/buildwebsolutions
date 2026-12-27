import logo from "@/assets/buildweb-logo.jpg.asset.json";
import { cn } from "@/lib/utils";

/** The official BuildWeb Solutions "B" mark, used as supplied. */
export function Logo({ className, priority = false }: { className?: string; priority?: boolean }) {
  return (
    <img
      src={logo.url}
      alt="BuildWeb Solutions logo"
      width={96}
      height={96}
      loading={priority ? "eager" : "lazy"}
      {...(priority ? { fetchPriority: "high" as const } : {})}
      className={cn("size-10 rounded-full object-cover", className)}
    />
  );
}
