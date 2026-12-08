import type { ReactNode } from "react";

/** A section's heading inside a screen, in the serif: it has a voice. */
export function SectionTitle({
  children,
  className = "",
  count,
}: {
  children: ReactNode;
  className?: string;
  count?: number;
}) {
  return (
    <h2 className={`display settle mt-0 mb-3 flex items-baseline gap-2 text-[22px] ${className}`}>
      {children}
      {count !== undefined && (
        <span className="font-sans text-[14px] font-normal text-ink-faint">{count}</span>
      )}
    </h2>
  );
}
