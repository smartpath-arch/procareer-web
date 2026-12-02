/**
 * ProCareer API helpers for the share and twibbon pages.
 *
 * NEXT_PUBLIC_API_URL may be set with or without the "/api" suffix
 * (e.g. "http://localhost:4000" or "https://api.procareer.id/api");
 * both are normalised here. NEXT_PUBLIC_* values are baked in at build time.
 */
const CONFIGURED_API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "").trim();
const IS_PRODUCTION = process.env.NODE_ENV === "production";

// Only local development falls back to localhost. In production a missing value
// is a deployment mistake: fail loudly instead of silently calling localhost.
const RAW = (
  CONFIGURED_API_URL || (IS_PRODUCTION ? "" : "http://localhost:4000")
).replace(/\/+$/, "");

/** Origin that serves /uploads/** (no /api suffix). */
export const API_ORIGIN = RAW.replace(/\/api$/, "");

/** Base for REST calls, always ending in /api. */
export const API_BASE = `${API_ORIGIN}/api`;

/** Public website address used in shareable links, e.g. "https://procareer.id". */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "")
  .trim()
  .replace(/\/+$/, "");

/** How long the server waits for the API before showing the "Gagal memuat" state. */
const API_TIMEOUT_MS = 5000;

async function apiFetch(path: string): Promise<Response> {
  if (!API_ORIGIN) {
    throw new Error(
      "NEXT_PUBLIC_API_URL is not set. Set it to the ProCareer API (e.g. https://api.procareer.id) before building.",
    );
  }
  return fetch(`${API_BASE}${path}`, {
    cache: "no-store",
    signal: AbortSignal.timeout(API_TIMEOUT_MS),
  });
}

/** Turn a stored path like "/uploads/x.png" into an absolute URL. */
export function resolveAssetUrl(u?: string | null): string {
  if (!u) return "";
  if (/^https?:\/\//i.test(u)) return u;
  return `${API_ORIGIN}${u.startsWith("/") ? u : `/${u}`}`;
}

/**
 * Next.js passes dynamic route params still URL-encoded ("Mission%20Key").
 * Decode once before re-encoding for the API call, otherwise a key with a
 * space or other special character is sent as "Mission%2520Key" and 404s.
 */
function pathSegment(value: string): string {
  let decoded = value;
  try {
    decoded = decodeURIComponent(value);
  } catch {
    // Malformed escape sequence: use the value as it is.
  }
  return encodeURIComponent(decoded);
}

export type MissionResponse = {
  missionKey: string;
  title: string;
  description: string;
  instruction: string;
  isActive: boolean;
  posters: {
    id: string;
    title: string;
    description: string;
    imageUrl: string;
    order: number;
  }[];
  caption?: { content: string } | null;
};

/** Public mission by key. Returns null when it does not exist. Throws on network/server errors. */
export async function fetchMission(
  missionKey: string,
): Promise<MissionResponse | null> {
  const res = await apiFetch(`/poster-mission/${pathSegment(missionKey)}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Poster mission request failed: ${res.status}`);
  const json = await res.json();
  return json.data ?? null;
}

export type TwibbonInstructions = { required: string[]; optional: string[] };

export type TwibbonCampaign = {
  id: string;
  title: string;
  slug: string;
  caption: string;
  frameUrl: string;
  posterUrl: string;
  instructions: TwibbonInstructions;
};

function normalizeInstructions(raw: unknown): TwibbonInstructions {
  if (!raw) return { required: [], optional: [] };
  if (Array.isArray(raw)) return { required: raw.map(String), optional: [] };
  if (typeof raw === "object") {
    const r = raw as { required?: unknown; optional?: unknown };
    return {
      required: Array.isArray(r.required) ? r.required.map(String) : [],
      optional: Array.isArray(r.optional) ? r.optional.map(String) : [],
    };
  }
  return { required: [], optional: [] };
}

/** Published twibbon by slug. Returns null when missing or unpublished (API answers 404). */
export async function fetchTwibbon(
  slug: string,
): Promise<TwibbonCampaign | null> {
  const res = await apiFetch(`/twibbons/${pathSegment(slug)}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Twibbon request failed: ${res.status}`);
  const json = await res.json();
  const item = json?.item ?? json?.data;
  if (!item) return null;
  return {
    id: item.id,
    title: item.title ?? "Twibbon",
    slug: item.slug ?? slug,
    caption: item.caption ?? "",
    frameUrl: resolveAssetUrl(item.frameUrl ?? item.framePath),
    posterUrl: resolveAssetUrl(item.posterUrl ?? item.posterPath),
    instructions: normalizeInstructions(item.instructions),
  };
}
