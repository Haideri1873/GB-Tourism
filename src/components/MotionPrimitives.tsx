"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion, useInView, MotionConfig } from "framer-motion";

export function MotionProvider({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

interface RevealProps {
  children: React.ReactNode;
  delay?: number;
  direction?: "up" | "down" | "left" | "right" | "none";
  className?: string;
}

export function Reveal({
  children,
  delay = 0,
  direction = "up",
  className = "",
}: RevealProps) {
  const offset =
    direction === "up"
      ? { y: 12, x: 0 }
      : direction === "down"
        ? { y: -12, x: 0 }
        : direction === "left"
          ? { x: 14, y: 0 }
          : direction === "right"
            ? { x: -14, y: 0 }
            : { x: 0, y: 0 };

  return (
    <motion.div
      initial={false}
      whileInView={{ opacity: 1, x: 0, y: 0 }}
      viewport={{ once: true, amount: "some" }}
      transition={{
        duration: 0.32,
        delay: Math.min(delay, 0.12),
        ease: [0.22, 1, 0.36, 1],
      }}
      style={{ willChange: offset.x || offset.y ? "transform" : undefined }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerContainer({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
  staggerDelay?: number;
}) {
  return <div className={className}>{children}</div>;
}

export function StaggerItem({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`transition-transform duration-200 ease-out ${className}`}
    >
      {children}
    </div>
  );
}

export function AnimatedCounter({
  target,
  suffix = "",
  duration = 0.8,
}: {
  target: number;
  suffix?: string;
  duration?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: "some" });
  const [value, setValue] = useState(target);

  useEffect(() => {
    if (!inView) return;
    let startTime: number | null = null;
    let frameId = 0;

    const tick = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / (duration * 1000), 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(eased * target));
      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [inView, target, duration]);

  return (
    <span ref={ref}>
      {value.toLocaleString("en-US")}
      {suffix}
    </span>
  );
}

export function SectionHeader({
  title,
  subtitle,
  actionLabel,
  actionHref,
}: {
  title: string;
  subtitle: string;
  actionLabel?: string;
  actionHref?: string;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
      <div className="flex items-start gap-3.5">
        <span className="mt-3.5 w-7 h-1 rounded-full bg-[#38b058] shrink-0" />
        <div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0f241d]">
            {title}
          </h2>
          <p className="text-sm sm:text-base text-slate-600 mt-1">{subtitle}</p>
        </div>
      </div>
      {actionLabel && actionHref && (
        <a
          href={actionHref}
          className="group inline-flex items-center gap-2 self-start sm:self-auto px-4 py-2 rounded-xl bg-white border border-emerald-900/15 text-xs sm:text-sm font-semibold text-[#0b4635] shadow-xs hover:bg-[#0b4635] hover:text-white transition-all duration-200"
        >
          {actionLabel}
          <span className="transition-transform duration-200 group-hover:translate-x-1">
            →
          </span>
        </a>
      )}
    </div>
  );
}
