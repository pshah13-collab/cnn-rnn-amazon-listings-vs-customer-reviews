"use client";

import React from "react";
import { motion } from "framer-motion";

export type StampVariant = "AS PICTURED" | "LOOKS WORSE" | string;

interface StampProps {
  label: StampVariant;
  score?: number | string;
  rotation?: number; // degrees
  animate?: boolean;
  className?: string;
}

export function Stamp({
  label,
  score,
  rotation = -4,
  animate = true,
  className = "",
}: StampProps) {
  const isPositive = label === "AS PICTURED";
  const colorClasses = isPositive
    ? "border-stamp-teal text-stamp-teal bg-stamp-teal/10"
    : "border-stamp-red text-stamp-red bg-stamp-red/10";

  const content = (
    <div
      className={`inline-flex flex-col items-center justify-center px-3.5 py-1.5 rounded-sm border-2 border-dashed uppercase tracking-widest font-heading font-black select-none shadow-sm ${colorClasses} ${className}`}
      style={{
        transform: `rotate(${rotation}deg)`,
      }}
    >
      <div className="flex items-center gap-2">
        <span className="text-base sm:text-lg leading-none">{label}</span>
        {score !== undefined && (
          <span className="font-mono text-xs px-1 py-0.5 rounded bg-current/10 font-bold">
            GAP: {score}
          </span>
        )}
      </div>
      <span className="font-mono text-[8px] tracking-tight opacity-75 mt-0.5">
        INSPECTED • VERIFIED
      </span>
    </div>
  );

  if (!animate) {
    return content;
  }

  return (
    <motion.div
      initial={{ scale: 1.8, rotate: rotation - 8, opacity: 0 }}
      animate={{ scale: 1, rotate: rotation, opacity: 1 }}
      transition={{
        type: "spring",
        stiffness: 400,
        damping: 22,
        duration: 0.35,
      }}
      className="inline-block"
    >
      {content}
    </motion.div>
  );
}
