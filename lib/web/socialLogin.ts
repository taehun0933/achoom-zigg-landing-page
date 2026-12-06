// 웹(랜딩) 카카오·애플·구글 로그인 (앱과 같은 ZIGG 계정) — zigg-admin-page utils/socialLogin.ts 와 같은 방식
//  - 카카오: 인가 코드 리다이렉트 → /login/kakao 에서 code 를 백엔드로 전달 (SDK 불필요)
//  - 애플: Sign in with Apple JS 팝업 → id_token 을 백엔드로 전달
//  - 구글: Google Identity Services 버튼 → credential(id_token) 을 백엔드로 전달
// 필요 env: NEXT_PUBLIC_KAKAO_REST_API_KEY, NEXT_PUBLIC_APPLE_SERVICES_ID, (선택) NEXT_PUBLIC_GOOGLE_CLIENT_ID

const KAKAO_REST_API_KEY = process.env.NEXT_PUBLIC_KAKAO_REST_API_KEY ?? "";
const APPLE_SERVICES_ID = process.env.NEXT_PUBLIC_APPLE_SERVICES_ID ?? "";
// 앱 GoogleSignin webClientId 와 같은 웹 클라이언트 (공개값). 백엔드 oauth.google.audiences 와 일치해야 함
const GOOGLE_CLIENT_ID =
  process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ??
  "440804946564-ka0r85601ivfheml5tiohjpg3rb08gdl.apps.googleusercontent.com";
const GOOGLE_SDK_URL = "https://accounts.google.com/gsi/client";
const APPLE_SDK_URL =
  "https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/ko_KR/appleid.auth.js";

export const kakaoRedirectUri = () => `${window.location.origin}/login/kakao`;

export function startKakaoLogin(state?: string): void {
  if (!KAKAO_REST_API_KEY) {
    throw new Error("카카오 로그인 설정이 아직 완료되지 않았어요.");
  }
  const params = new URLSearchParams({
    client_id: KAKAO_REST_API_KEY,
    redirect_uri: kakaoRedirectUri(),
    response_type: "code",
  });
  if (state) params.set("state", state);
  window.location.href = `https://kauth.kakao.com/oauth/authorize?${params.toString()}`;
}

interface AppleIDAuth {
  init: (config: Record<string, unknown>) => void;
  signIn: () => Promise<{ authorization: { id_token: string } }>;
}

function loadAppleSdk(): Promise<AppleIDAuth> {
  const w = window as Window & { AppleID?: { auth: AppleIDAuth } };
  if (w.AppleID) return Promise.resolve(w.AppleID.auth);
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = APPLE_SDK_URL;
    script.async = true;
    script.onload = () =>
      w.AppleID ? resolve(w.AppleID.auth) : reject(new Error("Apple 로그인을 불러오지 못했어요."));
    script.onerror = () => reject(new Error("Apple 로그인을 불러오지 못했어요."));
    document.head.appendChild(script);
  });
}

// 팝업 취소 시 null
export async function getAppleIdToken(): Promise<string | null> {
  if (!APPLE_SERVICES_ID) {
    throw new Error("Apple 로그인 설정이 아직 완료되지 않았어요.");
  }
  const auth = await loadAppleSdk();
  auth.init({
    clientId: APPLE_SERVICES_ID,
    scope: "",
    redirectURI: `${window.location.origin}/login`,
    usePopup: true,
  });
  try {
    const res = await auth.signIn();
    return res.authorization.id_token;
  } catch (e) {
    const code = (e as { error?: string })?.error;
    if (code === "popup_closed_by_user" || code === "user_cancelled_authorize") return null;
    throw new Error("Apple 로그인에 실패했어요.");
  }
}

interface GoogleAccountsId {
  initialize: (config: {
    client_id: string;
    callback: (res: { credential?: string }) => void;
    ux_mode?: "popup" | "redirect";
    auto_select?: boolean;
  }) => void;
  renderButton: (el: HTMLElement, options: Record<string, unknown>) => void;
}

function loadGoogleSdk(): Promise<GoogleAccountsId> {
  const w = window as Window & { google?: { accounts?: { id?: GoogleAccountsId } } };
  if (w.google?.accounts?.id) return Promise.resolve(w.google.accounts.id);
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = GOOGLE_SDK_URL;
    script.async = true;
    script.onload = () =>
      w.google?.accounts?.id
        ? resolve(w.google.accounts.id)
        : reject(new Error("Google 로그인을 불러오지 못했어요."));
    script.onerror = () => reject(new Error("Google 로그인을 불러오지 못했어요."));
    document.head.appendChild(script);
  });
}

// 구글은 자체 팝업 API 가 없어 공식 버튼(GIS)을 디자인 버튼 위에 투명하게 겹쳐 클릭을 받는다.
// 로그인 성공 시 onIdToken(credential) 호출.
export async function mountGoogleButton(
  container: HTMLElement,
  onIdToken: (idToken: string) => void
): Promise<void> {
  const gis = await loadGoogleSdk();
  gis.initialize({
    client_id: GOOGLE_CLIENT_ID,
    ux_mode: "popup",
    auto_select: false,
    callback: (res) => {
      if (res.credential) onIdToken(res.credential);
    },
  });
  container.innerHTML = "";
  gis.renderButton(container, {
    type: "standard",
    theme: "outline",
    size: "large",
    text: "continue_with",
    width: Math.min(400, Math.max(200, Math.round(container.clientWidth))),
  });
}
