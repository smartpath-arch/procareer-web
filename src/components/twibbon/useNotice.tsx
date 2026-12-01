"use client";

import { useEffect, useRef, useState } from "react";

export type Notice = { type: "success" | "error"; text: string } | null;

/** Small status message that hides itself after `ttlMs`. */
export function useNotice(ttlMs = 7000) {
  const [notice, setNotice] = useState<Notice>(null);
  const timer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current);
    },
    [],
  );

  const show = (next: Notice) => {
    setNotice(next);
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setNotice(null), ttlMs);
  };

  return { notice, show };
}

export function NoticeText({ notice }: { notice: Notice }) {
  if (!notice) return null;
  return (
    <div className="mt-3 flex justify-center">
      <p
        className={[
          "w-full max-w-sm rounded-xl px-4 py-2 text-center text-sm",
          notice.type === "success"
            ? "bg-emerald-50 text-emerald-700"
            : "bg-rose-50 text-rose-700",
        ].join(" ")}
        role="status"
        aria-live="polite"
      >
        {notice.text}
      </p>
    </div>
  );
}
