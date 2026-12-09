/* ============================================================
   웹(오디션 지원·티켓·내 페이지) — zigg-backend API 클라이언트
   토큰은 localStorage 에 "Bearer ..." 그대로 보관 (앱과 같은 JWT)
   ============================================================ */

export const API_BASE =
  process.env.NEXT_PUBLIC_ZIGG_API_BASE ?? "https://prod.achoom-zigg.com";

const TOKEN_KEY = "zigg_web_token";

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* noop */
  }
  window.dispatchEvent(new Event("zigg-auth"));
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

type Opts = {
  method?: string;
  body?: unknown;
  auth?: boolean;
  headers?: Record<string, string>;
};

/** JSON 요청. 응답 본문과 Authorization 헤더를 함께 돌려준다 */
export async function request<T>(
  path: string,
  { method = "GET", body, auth = true, headers = {} }: Opts = {}
): Promise<{ data: T; authorization: string | null }> {
  const h: Record<string, string> = { ...headers };
  if (body !== undefined) h["Content-Type"] = "application/json";
  if (auth) {
    const token = getToken();
    if (token) h.Authorization = token;
  }
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method,
      headers: h,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, "네트워크 연결을 확인해 주세요.");
  }
  if (res.status === 401 && auth) setToken(null);
  const text = await res.text();
  let json: unknown = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = text;
  }
  if (!res.ok) {
    const msg =
      (json && typeof json === "object" && "message" in json
        ? String((json as { message: unknown }).message)
        : "") || "요청을 처리하지 못했어요. 잠시 후 다시 시도해 주세요.";
    throw new ApiError(res.status, msg);
  }
  return { data: json as T, authorization: res.headers.get("Authorization") };
}

export async function api<T>(path: string, opts?: Opts): Promise<T> {
  return (await request<T>(path, opts)).data;
}

/* ---------------- types ---------------- */

export interface AuditionDto {
  id: number;
  title: string;
  company: string;
  qualification: string | null;
  thumbnail: { imageKey: string; onClickUrl: string | null };
  startDate: string; // YYYY-MM-DD
  endDate: string;
  applicationCount: number;
  isAlwaysOn?: boolean;
  feedbackFinalizedAt?: string | null;
}

export type FeedbackType = "NONE" | "BASIC" | "ADVANCED";

export interface FeedbackOption {
  feedbackType: FeedbackType;
  ticketAmount: number;
  ticketType: "SILVER" | "BRONZE";
  enabled: boolean;
}

export interface ApplicationRequest {
  name: string;
  ageOrYear: string;
  height: string;
  weight: string;
  gender: string;
  nation: string;
  desiredPosition: string;
  introduction: string;
  images: number[];
  videos: number[];
  instagramId: string;
  contactInfo: string;
  acceptFeedback: boolean;
  feedbackType: FeedbackType;
  requestKey: string;
}

export interface ApplicationDto {
  id: number;
  name: string;
  desiredPosition: string;
  createdAt: string;
  feedbackType?: FeedbackType;
  acceptFeedback?: boolean;
  deletedAt?: string | null;
  images: { imageKey: string }[];
  videos: { videoId?: number | null; videoUrl: string; thumbnailUrl?: string | null }[];
}

export interface FeedbackDto {
  id: number;
  textReview: string;
  reviewer: { nickname?: string | null; name?: string | null };
  auditionTitle?: string | null;
  createdAt?: string;
  itemScores?: { feedbackItemId: number; name: string; score: number }[];
  peerAverages?: { feedbackItemId: number; average: number }[] | null;
  pins?: { id: number; videoId: number; positionMs: number; message: string }[];
}

export interface RemainTickets {
  remainTicketAmount: number;
  silverTicketAmount: number;
  bronzeTicketAmount: number;
}

export type TicketLogType =
  | "USE"
  | "PURCHASE"
  | "AUDITION_CANCEL"
  | "REFUND"
  | "ADMIN_ADJUSTMENT"
  | "CHALLENGE_REWARD"
  | "BOOST_USE";

export interface TicketLogDto {
  id: number;
  ticket: { name: string; ticketType?: "SILVER" | "BRONZE" };
  usedAmount: number;
  type: TicketLogType;
  audition?: AuditionDto | null;
  createdAt: string;
}

export interface MeDto {
  id: number;
  name: string | null;
  nickname: string | null;
  nationality: string | null;
  profileImage?: { url: string } | null;
}

export interface WebLoginResult {
  signupRequired: boolean;
  signupToken: string | null;
  userId: number | null;
  nickname: string | null;
}

/* ---------------- endpoints ---------------- */

export const fetchOngoingAuditions = async (): Promise<AuditionDto[]> => {
  const [ongoing, alwaysOn] = await Promise.all([
    api<AuditionDto[]>("/api/v0/auditions/ongoing", { auth: false }).catch(
      () => [] as AuditionDto[]
    ),
    api<AuditionDto | null>("/api/v0/auditions/always-on", { auth: false }).catch(
      () => null
    ),
  ]);
  const list = Array.isArray(ongoing) ? [...ongoing] : [];
  if (alwaysOn && !list.some((a) => a.id === alwaysOn.id)) list.push(alwaysOn);
  return list;
};

export const webLogin = (body: {
  platform: "KAKAO" | "APPLE" | "GOOGLE";
  code?: string;
  redirectUri?: string;
  idToken?: string;
}) =>
  request<WebLoginResult>("/api/v1/web/auth/oauth/login", {
    method: "POST",
    body,
    auth: false,
  });

export const webSignup = (body: {
  signupToken: string;
  nickname: string;
  name?: string;
  nationality?: string;
}) =>
  request<WebLoginResult>("/api/v1/web/auth/oauth/signup", {
    method: "POST",
    body,
    auth: false,
  });

// 아이디(또는 이메일)·비밀번호 로그인·회원가입
export const webIdLogin = (body: { loginId: string; password: string }) =>
  request<WebLoginResult>("/api/v1/web/auth/id/login", {
    method: "POST",
    body,
    auth: false,
  });

export const webIdSignup = (body: {
  loginId: string;
  password: string;
  passwordConfirm: string;
  nickname: string;
  name?: string;
  nationality?: string;
}) =>
  request<WebLoginResult>("/api/v1/web/auth/id/signup", {
    method: "POST",
    body,
    auth: false,
  });

// 웹 테스트 결제 — 서버에 지정된 테스트 계정만 (실제 결제 없이 티켓 지급)
export const fetchTestPurchaseMode = () =>
  api<{ testAccount: boolean }>("/api/v1/payments/web/test/mode");
export const testPurchase = (sku: string) =>
  api<{ name: string; ticketType: string; amount: number }>("/api/v1/payments/web/test/purchase", {
    method: "POST",
    body: { sku },
  });

export const checkNicknameTaken = async (nickname: string): Promise<boolean> => {
  const r = await api<{ used: boolean }>("/api/v0/auth/nickname", {
    method: "POST",
    body: { nickname },
    auth: false,
  });
  return Boolean(r?.used);
};

export const fetchMe = () => api<MeDto>("/api/v1/users/me");
export const fetchRemainTickets = () => api<RemainTickets>("/api/v0/tickets/my/remain");
export const fetchTicketLogs = (type: TicketLogType) =>
  api<TicketLogDto[]>(`/api/v0/tickets/my/logs?type=${type}`);
export const fetchMyAuditions = () => api<AuditionDto[]>("/api/v0/auditions/my");
export const fetchIsApplied = (id: number) => api<boolean>(`/api/v0/auditions/${id}/applied`);
export const fetchFeedbackOptions = (id: number) =>
  api<FeedbackOption[]>(`/api/v0/auditions/${id}/feedback-options`);
export const fetchMyApplications = (id: number) =>
  api<ApplicationDto[]>(`/api/v0/auditions/${id}/applications/my`);
export const fetchMyFeedbacks = (id: number) =>
  api<FeedbackDto[]>(`/api/v0/auditions/${id}/feedbacks`);
export const createApplication = (id: number, body: ApplicationRequest) =>
  api<ApplicationDto>(`/api/v0/auditions/${id}`, { method: "POST", body });

/* ---------------- 업로드 (presigned PUT) ---------------- */

interface ContentResponse {
  contentId: number;
  url: string;
}

async function putToS3(url: string, blob: Blob, contentType: string) {
  let res: Response;
  try {
    res = await fetch(url, {
      method: "PUT",
      headers: { "Content-Type": contentType },
      body: blob,
    });
  } catch {
    throw new ApiError(0, "파일 업로드에 실패했어요. 네트워크를 확인해 주세요.");
  }
  if (!res.ok) throw new ApiError(res.status, "파일 업로드에 실패했어요.");
}

export async function uploadImage(
  blob: Blob,
  width: number,
  height: number,
  purpose = "APPLICATION_IMAGE"
): Promise<number> {
  const r = await api<ContentResponse>(`/api/v0/contents/image?purpose=${purpose}`, {
    method: "POST",
    body: { extension: "JPG", width, height },
  });
  await putToS3(r.url, blob, "image/jpeg");
  return r.contentId;
}

export async function uploadVideo(
  file: File,
  durationSec: number,
  extension: string,
  thumbnailImageId?: number
): Promise<number> {
  const r = await api<ContentResponse>(
    "/api/v0/contents/video?purpose=APPLICATION_VIDEO",
    {
      method: "POST",
      body: {
        videoDuration: String(durationSec),
        videoExtension: extension.toUpperCase(),
        thumbnailImageId,
      },
    }
  );
  await putToS3(r.url, file, file.type || `video/${extension.toLowerCase()}`);
  return r.contentId;
}
