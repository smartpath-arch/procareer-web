import type { Metadata } from "next";
import { cache } from "react";
import PosterDownloadCard from "@/components/share/PosterDownloadCard";
import CaptionCard from "@/components/share/CaptionCard";
import ShareHeader from "@/components/share/ShareHeader";
import { AlertTriangle, Lock } from "lucide-react";
import {
  fetchMission,
  resolveAssetUrl,
  type MissionResponse,
} from "@/lib/procareer-api";

// Content is managed in ProCareer Admin (Poster Mission), never hardcoded here.
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ missionKey: string }> };

// cache(): generateMetadata and the page share one API call per request.
const loadMission = cache(
  async (
    missionKey: string,
  ): Promise<{ mission: MissionResponse | null; failed: boolean }> => {
    try {
      return { mission: await fetchMission(missionKey), failed: false };
    } catch (err) {
      console.error("[share] failed to load mission", missionKey, err);
      return { mission: null, failed: true };
    }
  },
);

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { missionKey } = await params;
  const { mission } = await loadMission(missionKey);
  if (!mission) return { title: "Poster Mission" };
  // First poster as the link preview image (WhatsApp, Instagram, etc.).
  const first = [...(mission.posters ?? [])].sort(
    (a, b) => a.order - b.order,
  )[0];
  const image =
    mission.isActive && first ? resolveAssetUrl(first.imageUrl) : "";
  const description = mission.description || undefined;
  return {
    title: mission.title,
    description,
    openGraph: image
      ? { title: mission.title, description, images: [image] }
      : undefined,
  };
}

function StateCard({
  icon,
  title,
  badge,
  message,
}: {
  icon: React.ReactNode;
  title: string;
  badge?: string;
  message: string;
}) {
  return (
    <main className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="bg-white max-w-md w-full p-8 rounded-2xl shadow-lg text-center space-y-6">
        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto">
          {icon}
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
          {badge && (
            <div className="inline-block px-3 py-1 bg-red-100 text-red-600 rounded-full text-sm font-medium">
              {badge}
            </div>
          )}
          <p className="text-gray-500">{message}</p>
        </div>
      </div>
    </main>
  );
}

export default async function SharePage({ params }: Params) {
  const { missionKey } = await params;
  const { mission, failed } = await loadMission(missionKey);

  if (failed) {
    return (
      <StateCard
        icon={<AlertTriangle className="w-8 h-8 text-gray-400" />}
        title="Gagal memuat misi"
        message="Terjadi gangguan saat mengambil data poster mission. Coba muat ulang halaman ini beberapa saat lagi."
      />
    );
  }

  if (!mission) {
    return (
      <StateCard
        icon={<Lock className="w-8 h-8 text-gray-400" />}
        title="Mission Not Found"
        message="The poster mission you are looking for does not exist or the link is invalid."
      />
    );
  }

  if (!mission.isActive) {
    return (
      <StateCard
        icon={<Lock className="w-8 h-8 text-gray-400" />}
        title={mission.title}
        badge="Mission Closed"
        message="This poster mission is no longer active. You can no longer download materials from this link."
      />
    );
  }

  const posters = [...(mission.posters ?? [])].sort(
    (a, b) => a.order - b.order,
  );

  return (
    <main className="min-h-screen bg-gray-100 py-10">
      <div className="mx-auto px-4 space-y-10 max-w-4xl">
        <ShareHeader
          title={mission.title}
          description={mission.description}
          instruction={mission.instruction}
        />

        {posters.map((poster, index) => {
          const url = resolveAssetUrl(poster.imageUrl);
          return (
            <PosterDownloadCard
              key={poster.id}
              number={index + 1}
              title={poster.title}
              description={poster.description}
              imageSrc={url}
              filePath={url}
            />
          );
        })}

        {mission.caption?.content && (
          <CaptionCard
            title="Caption Poster Sharing"
            description="Copy caption dan kirim bersama poster"
            caption={mission.caption.content}
          />
        )}
      </div>
    </main>
  );
}
