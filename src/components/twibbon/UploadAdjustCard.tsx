"use client";

import TwibbonEditor from "@/components/twibbon/editor/TwibbonEditor";
import StepCard from "./StepCard";

export default function UploadAdjustCard({
  frameSrc,
  outputFileName,
  onExported,
}: {
  frameSrc: string;
  outputFileName: string;
  onExported: (file: File) => void;
}) {
  return (
    <StepCard
      step={1}
      title="Upload & Adjust"
      subtitle="Geser foto di preview, lalu zoom sampai pas 💜"
    >
      <div className="mt-3 sm:mt-4 rounded-2xl border border-purple-200 p-3 sm:p-4">
        <TwibbonEditor
          frameSrc={frameSrc}
          outputFileName={outputFileName}
          onExported={onExported}
        />
      </div>

      <div className="mt-3 sm:mt-4 text-[11px] sm:text-xs text-slate-600">
        <p className="font-semibold">Tips:</p>
        <ul className="list-disc pl-5 space-y-1">
          <li>Gunakan scroll / trackpad untuk zoom (laptop).</li>
          <li>Cubit dengan 2 jari untuk zoom (HP/Tablet).</li>
          <li>Tekan Reset kalau mau balik ke posisi awal.</li>
        </ul>
      </div>
    </StepCard>
  );
}
