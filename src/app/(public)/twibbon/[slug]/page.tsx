import type { Metadata } from "next";
import { headers } from "next/headers";
import { cache } from "react";
import { AlertTriangle, Lock } from "lucide-react";
import TwibbonView from "@/components/twibbon/TwibbonView";
import {
  SITE_URL,
  fetchTwibbon,
  type TwibbonCampaign,
} from "@/lib/procareer-api";

// Campaign data comes from ProCareer Admin -> ProCareer API (published only).
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ slug: string }> };

// cache(): generateMetadata and the page share one API call per request.
const loadTwibbon = cache(
  async (
    slug: string,
  ): Promise<{ campaign: TwibbonCampaign | null; failed: boolean }> => {
    try {
      return { campaign: await fetchTwibbon(slug), failed: false };
    } catch (err) {
      console.error("[twibbon] failed to load", slug, err);
      return { campaign: null, failed: true };
    }
  },
);

/** Public site address for the "copy link" button: NEXT_PUBLIC_SITE_URL, else the request host. */
async function siteOrigin(): Promise<string> {
  if (SITE_URL) return SITE_URL;
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "procareer.id";
  const proto =
    h.get("x-forwarded-proto") ??
    (/^(localhost|127\.0\.0\.1)/.test(host) ? "http" : "https");
  return `${proto}://${host}`;
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const { campaign } = await loadTwibbon(slug);
  if (!campaign) return { title: "Twibbon" };
  return {
    title: campaign.title,
    openGraph: campaign.posterUrl
      ? { title: campaign.title, images: [campaign.posterUrl] }
      : undefined,
  };
}

function StateCard({
  icon,
  title,
  message,
}: {
  icon: React.ReactNode;
  title: string;
  message: string;
}) {
  return (
    <main className="min-h-screen bg-[#E6E6E6] flex items-center justify-center p-4">
      <div className="bg-white max-w-md w-full p-8 rounded-2xl shadow-lg text-center space-y-6">
        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto">
          {icon}
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
          <p className="text-gray-500">{message}</p>
        </div>
      </div>
    </main>
  );
}

export default async function TwibbonPage({ params }: Params) {
  const { slug } = await params;
  const { campaign, failed } = await loadTwibbon(slug);

  if (failed) {
    return (
      <StateCard
        icon={<AlertTriangle className="w-8 h-8 text-gray-400" />}
        title="Gagal memuat twibbon"
        message="Terjadi gangguan saat mengambil data twibbon. Coba muat ulang halaman ini beberapa saat lagi."
      />
    );
  }

  if (!campaign) {
    return (
      <StateCard
        icon={<Lock className="w-8 h-8 text-gray-400" />}
        title="Twibbon tidak ditemukan"
        message="Twibbon ini belum dipublikasikan, sudah ditutup, atau link-nya salah."
      />
    );
  }

  // The campaign's unique public link.
  const campaignUrl = `${await siteOrigin()}/twibbon/${encodeURIComponent(campaign.slug)}`;

  return <TwibbonView campaign={campaign} campaignUrl={campaignUrl} />;
}
