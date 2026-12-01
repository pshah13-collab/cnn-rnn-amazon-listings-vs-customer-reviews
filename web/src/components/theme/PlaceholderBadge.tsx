import { AlertCircle } from "lucide-react";

export function PlaceholderBadge({
  placeholder = false,
  className = "",
}: {
  placeholder?: boolean;
  className?: string;
}) {
  if (!placeholder) {
    return null;
  }

  return (
    <div
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/30 font-mono text-[11px] font-semibold tracking-tight uppercase select-none ${className}`}
      title="Sample data badge"
    >
      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
      <span>Sample data — real results coming soon.</span>
    </div>
  );
}
