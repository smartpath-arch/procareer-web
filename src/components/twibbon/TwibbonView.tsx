"use client";

import { useState } from "react";
import type { TwibbonCampaign } from "@/lib/procareer-api";
import UploadAdjustCard from "./UploadAdjustCard";
import DownloadPosterCard from "./DownloadPosterCard";
import CopyCaptionCard from "./CopyCaptionCard";
import ShareInstagramCard from "./ShareInstagramCard";

export default function TwibbonView({
  campaign,
  campaignUrl,
}: {
  campaign: TwibbonCampaign;
  campaignUrl: string;
}) {
  // Last exported twibbon, reused by the Instagram share step.
  const [twibbonFile, setTwibbonFile] = useState<File | null>(null);
  const slug = campaign.slug || "procareer";

  return (
    <main className="w-full min-h-screen bg-[#E6E6E6]">
      <div className="mx-auto w-full max-w-4xl px-4 py-6 md:py-10">
        <div className="rounded-2xl border bg-slate-50 p-5 md:p-6 shadow-sm transition-shadow hover:shadow-md">
          <div className="flex items-start gap-4">
            <div className="h-14 w-14 md:h-16 md:w-16 rounded-full bg-white border border-slate-200 shadow-sm flex items-center justify-center overflow-hidden shrink-0 p-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/assets/icon/iconprocareer.svg"
                alt="ProCareer"
                className="h-full w-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] sm:text-xs font-semibold text-slate-500">
                PROCAREER TWIBBON
              </p>
              <h1 className="mt-1 text-lg leading-tight sm:text-xl md:text-3xl font-bold text-slate-800 break-words">
                {campaign.title}
              </h1>
            </div>
          </div>
        </div>

        <div className="mt-6 space-y-5">
          <UploadAdjustCard
            frameSrc={campaign.frameUrl}
            outputFileName={`twibbon-${slug}.png`}
            onExported={setTwibbonFile}
          />
          <DownloadPosterCard
            posterUrl={campaign.posterUrl}
            downloadName={`poster-${slug}.png`}
          />
          <CopyCaptionCard caption={campaign.caption} />
          <ShareInstagramCard
            required={campaign.instructions.required}
            optional={campaign.instructions.optional}
            caption={campaign.caption}
            twibbonFile={twibbonFile}
            campaignUrl={campaignUrl}
          />
        </div>
      </div>
    </main>
  );
}
