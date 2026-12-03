"use client";

import StepCard from "./StepCard";
import { NoticeText, useNotice } from "./useNotice";

export default function DownloadPosterCard({
  posterUrl,
  downloadName = "poster-procareer.png",
}: {
  posterUrl: string;
  downloadName?: string;
}) {
  const { notice, show } = useNotice();

  const downloadPoster = async () => {
    try {
      const res = await fetch(posterUrl);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = downloadName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      show({ type: "success", text: "Poster berhasil didownload ✅" });
    } catch {
      // Fallback: open the file so it can be saved manually.
      window.open(posterUrl, "_blank", "noopener,noreferrer");
      show({
        type: "success",
        text: "Poster dibuka di tab baru. Jika tidak otomatis, simpan manual ya.",
      });
    }
  };

  return (
    <StepCard
      step={2}
      title="Download poster"
      subtitle="Poster resmi untuk dibagikan."
    >
      <button
        type="button"
        onClick={downloadPoster}
        disabled={!posterUrl}
        className="mt-4 w-full rounded-full bg-[#431f70] hover:bg-[#24123a] px-6 py-3 text-white font-bold disabled:opacity-50"
      >
        Download Poster
      </button>
      <NoticeText notice={notice} />
    </StepCard>
  );
}
