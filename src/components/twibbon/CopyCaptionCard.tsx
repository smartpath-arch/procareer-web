"use client";

import StepCard from "./StepCard";
import { NoticeText, useNotice } from "./useNotice";

export default function CopyCaptionCard({ caption }: { caption: string }) {
  const { notice, show } = useNotice();

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(caption);
      show({ type: "success", text: "Caption berhasil dicopy ✅" });
    } catch {
      show({
        type: "error",
        text: "Gagal copy otomatis. Silakan copy manual ya.",
      });
    }
  };

  return (
    <StepCard
      step={3}
      title="Copy caption IG"
      subtitle="Biar tinggal paste di Instagram."
    >
      <div className="mt-4 rounded-2xl border border-purple-200 bg-[#F5F5F5] p-4">
        <textarea
          readOnly
          value={caption}
          aria-label="Caption Instagram"
          className="w-full h-24 resize-none bg-transparent text-sm text-slate-800 outline-none overflow-y-auto"
        />
      </div>
      <button
        type="button"
        onClick={copy}
        disabled={!caption}
        className="mt-4 w-full rounded-full bg-[#431f70] hover:bg-[#24123a] px-6 py-3 text-white font-bold disabled:opacity-50"
      >
        Copy Caption
      </button>
      <NoticeText notice={notice} />
    </StepCard>
  );
}
