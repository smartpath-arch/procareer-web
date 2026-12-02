"use client";

// Instagram has no web API for posting from a browser. Like SmartPath, this
// step shows the posting rules and then hands over to Instagram. Improvement:
// on phones that support the Web Share API with files, the generated twibbon
// is passed to the native share sheet (where the user can pick Instagram).
// Everywhere else it falls back to opening Instagram after the image was
// downloaded in step 1.

import StepCard from "./StepCard";
import { NoticeText, useNotice } from "./useNotice";

const IG_URL = "https://www.instagram.com/";

export default function ShareInstagramCard({
  required,
  optional,
  caption,
  twibbonFile,
  campaignUrl,
}: {
  required: string[];
  optional: string[];
  caption: string;
  twibbonFile: File | null;
  campaignUrl: string;
}) {
  const { notice, show } = useNotice(9000);

  const share = async () => {
    if (!twibbonFile) {
      show({
        type: "error",
        text: "Download twibbon kamu dulu di langkah 1, lalu klik tombol ini lagi.",
      });
      return;
    }

    const data: ShareData = { files: [twibbonFile], text: caption };
    if (typeof navigator !== "undefined" && navigator.canShare?.(data)) {
      try {
        // iOS Safari only allows share() during the tap itself, so start it
        // before anything is awaited. Copy the caption alongside without
        // waiting (many apps drop shared text, so it is ready to paste).
        const sharing = navigator.share(data);
        navigator.clipboard?.writeText(caption).catch(() => undefined);
        await sharing;
        show({
          type: "success",
          text: "Pilih Instagram di menu share. Caption sudah dicopy, tinggal paste ✨",
        });
        return;
      } catch (err) {
        if ((err as DOMException)?.name === "AbortError") return;
      }
    }

    window.open(IG_URL, "_blank", "noopener,noreferrer");
    show({
      type: "success",
      text: "Instagram dibuka di tab baru. Upload twibbon + poster yang sudah kamu download, lalu paste caption.",
    });
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(campaignUrl);
      show({ type: "success", text: "Link twibbon berhasil dicopy ✅" });
    } catch {
      show({
        type: "error",
        text: "Gagal copy link. Salin manual dari address bar ya.",
      });
    }
  };

  const hasRequired = required.length > 0;
  const hasOptional = optional.length > 0;

  return (
    <StepCard
      step={4}
      title="Share to Instagram"
      subtitle="Ikuti arahan di bawah sebelum posting."
    >
      <div className="mt-4 rounded-2xl border border-purple-200 bg-[#F5F5F5] p-4">
        <div className="max-h-40 overflow-y-auto pr-2">
          <p className="text-sm font-semibold text-slate-900 mb-2">Required:</p>
          {hasRequired ? (
            <ul className="list-disc pl-5 text-sm text-slate-700 space-y-1">
              {required.map((x, i) => (
                <li key={`r-${i}`}>{x}</li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-500">Belum ada arahan.</p>
          )}
          {hasOptional && (
            <div className="mt-4">
              <p className="text-sm font-semibold text-slate-900">Optional:</p>
              <ul className="mt-2 list-disc pl-5 text-sm text-slate-700 space-y-1">
                {optional.map((x, i) => (
                  <li key={`o-${i}`}>{x}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={share}
        className="mt-4 w-full bg-gradient-to-r from-[#833ab4] via-[#fd1d1d] to-[#fcb045] hover:from-[#6f2e9c] hover:via-[#d81a1a] hover:to-[#e09a3d] transition-all duration-300 text-white text-sm py-2.5 rounded-full flex items-center justify-center gap-2"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          height={18}
          width={18}
          aria-hidden="true"
          fill="none"
          stroke="white"
          strokeWidth={2}
        >
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.5" cy="6.5" r="1" fill="white" stroke="none" />
        </svg>
        Share to Instagram
      </button>

      <button
        type="button"
        onClick={copyLink}
        className="mt-3 w-full rounded-full border border-[#431f70] text-[#431f70] hover:bg-purple-50 text-sm py-2.5 font-semibold"
      >
        Copy link twibbon
      </button>

      <NoticeText notice={notice} />
    </StepCard>
  );
}
