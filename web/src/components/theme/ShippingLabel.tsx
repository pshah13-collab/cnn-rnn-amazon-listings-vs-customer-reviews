import React from "react";

interface ShippingLabelProps {
  trackingId?: string;
  from?: string;
  to?: string;
  title?: string;
  stat?: string | number;
  statLabel?: string;
  children?: React.ReactNode;
  badge?: string;
  className?: string;
}

export function ShippingLabel({
  trackingId = "RR-EXP-2023-8942",
  from = "SELLER STUDIO LISTING",
  to = "BUYER DELIVERY (REALITY)",
  title,
  stat,
  statLabel,
  children,
  badge,
  className = "",
}: ShippingLabelProps) {
  return (
    <div
      className={`relative rounded-md bg-real-paper dark:bg-[#201B16] text-real-text dark:text-[#EBE5DB] border-2 border-dashed border-[#C9A27A] dark:border-[#524436] p-5 shadow-sm space-y-4 font-sans ${className}`}
    >
      {/* Header with Tracking barcode */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-[#C9A27A]/40 dark:border-[#524436] pb-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <span className="font-heading text-xl font-bold tracking-tight text-neutral-900 dark:text-white">
              PARCEL MANIFEST
            </span>
            {badge && (
              <span className="font-mono text-[10px] font-semibold px-2 py-0.5 rounded bg-stamp-red/10 text-stamp-red border border-stamp-red/30 uppercase">
                {badge}
              </span>
            )}
          </div>
          <p className="font-mono text-xs text-real-muted dark:text-[#A89D8F]">
            ID: {trackingId}
          </p>
        </div>

        {/* Faux Barcode Strip */}
        <div className="flex items-end gap-[2px] h-8 px-2 bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded select-none">
          {[3, 1, 2, 4, 1, 3, 2, 1, 4, 2, 1, 3, 1, 2, 4, 2, 1, 3, 2, 1, 4].map(
            (weight, idx) => (
              <div
                key={`bar-${idx}`}
                className="bg-neutral-900 dark:bg-neutral-100 rounded-[0.5px]"
                style={{
                  width: `${weight}px`,
                  height: `${14 + (idx % 3) * 5}px`,
                }}
              />
            )
          )}
        </div>
      </div>

      {/* FROM / TO grid */}
      <div className="grid grid-cols-2 gap-3 text-xs font-mono border-b border-[#C9A27A]/40 dark:border-[#524436] pb-3">
        <div className="space-y-0.5">
          <span className="text-[10px] uppercase text-real-muted dark:text-[#A89D8F] tracking-wider block">
            ORIGIN [FROM]
          </span>
          <span className="font-semibold text-neutral-900 dark:text-neutral-100 block truncate">
            {from}
          </span>
        </div>
        <div className="space-y-0.5">
          <span className="text-[10px] uppercase text-real-muted dark:text-[#A89D8F] tracking-wider block">
            DESTINATION [TO]
          </span>
          <span className="font-semibold text-neutral-900 dark:text-neutral-100 block truncate">
            {to}
          </span>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="space-y-2">
        {title && (
          <h3 className="font-heading text-lg font-bold text-neutral-900 dark:text-white leading-snug">
            {title}
          </h3>
        )}
        {children}
      </div>

      {/* Optional Large Stat */}
      {stat !== undefined && (
        <div className="flex items-baseline justify-between pt-2 border-t border-[#C9A27A]/40 dark:border-[#524436]">
          <span className="font-mono text-xs uppercase tracking-wider text-real-muted dark:text-[#A89D8F]">
            {statLabel || "MEASURED GAP"}
          </span>
          <span className="font-mono text-2xl font-black text-stamp-red">
            {stat}
          </span>
        </div>
      )}
    </div>
  );
}
