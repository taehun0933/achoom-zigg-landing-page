import Landing from "@/components/landing/Landing";
import type { AuditionDto } from "@/lib/web/api";
import "./web.css";
import type {
  BannerDto,
  ChallengeBannerDto,
  PublicStats,
} from "@/components/landing/data";

// zigg-backend 공개 API. 배포 환경에 맞춰 ZIGG_API_BASE 로 override 가능.
const API_BASE = process.env.ZIGG_API_BASE ?? "https://prod.achoom-zigg.com";

async function getBanners(): Promise<BannerDto[]> {
  try {
    const res = await fetch(`${API_BASE}/api/v0/notices/banners`, {
      next: { revalidate: 300 },
    });
    if (!res.ok) return [];
    const data = (await res.json()) as BannerDto[];
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

async function getStats(): Promise<PublicStats | null> {
  try {
    const res = await fetch(`${API_BASE}/api/v1/stats/public`, {
      next: { revalidate: 300 },
    });
    if (!res.ok) return null;
    return (await res.json()) as PublicStats;
  } catch {
    return null;
  }
}

async function getChallengeBanners(): Promise<ChallengeBannerDto[]> {
  try {
    const res = await fetch(`${API_BASE}/api/v1/challenges/banners`, {
      next: { revalidate: 300 },
    });
    if (!res.ok) return [];
    const data = (await res.json()) as ChallengeBannerDto[];
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

// 접수 중 오디션 (상시 모집 포함) — 비회원 공개 API
async function getOngoingAuditions(): Promise<AuditionDto[]> {
  const get = async <T,>(path: string): Promise<T | null> => {
    try {
      const res = await fetch(`${API_BASE}${path}`, { next: { revalidate: 300 } });
      if (!res.ok) return null;
      return (await res.json()) as T;
    } catch {
      return null;
    }
  };
  const [ongoing, alwaysOn] = await Promise.all([
    get<AuditionDto[]>("/api/v0/auditions/ongoing"),
    get<AuditionDto | null>("/api/v0/auditions/always-on"),
  ]);
  const list = Array.isArray(ongoing) ? [...ongoing] : [];
  if (alwaysOn && !list.some((a) => a.id === alwaysOn.id)) list.push(alwaysOn);
  return list;
}

export default async function Home() {
  const [banners, stats, challengeBanners, ongoingAuditions] = await Promise.all([
    getBanners(),
    getStats(),
    getChallengeBanners(),
    getOngoingAuditions(),
  ]);
  return (
    <Landing
      banners={banners}
      stats={stats}
      challengeBanners={challengeBanners}
      ongoingAuditions={ongoingAuditions}
    />
  );
}
