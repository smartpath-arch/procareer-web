import type { ReactNode } from "react";

/** Numbered step card used by every section of the twibbon page. */
export default function StepCard({
  step,
  title,
  subtitle,
  children,
}: {
  step: number;
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl border bg-slate-50 p-4 sm:p-5 md:p-6 shadow-sm transition-shadow hover:shadow-md">
      <div className="flex items-start gap-3 sm:items-center">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#431f70] text-white font-bold">
          {step}
        </div>
        <div className="min-w-0">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 leading-tight">
            {title}
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-slate-600 leading-snug">
            {subtitle}
          </p>
        </div>
      </div>
      {children}
    </section>
  );
}
