"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ApiError,
  checkNicknameTaken,
  setToken,
  webLogin,
  webSignup,
  type WebLoginResult,
} from "@/lib/web/api";
import { useAuth } from "@/lib/web/auth";
import { COUNTRIES } from "@/lib/web/countries";
import {
  getAppleIdToken,
  kakaoRedirectUri,
  mountGoogleButton,
  startKakaoLogin,
} from "@/lib/web/socialLogin";

type Step = "choose" | "working" | "signup";

/**
 * 로그인 · 회원가입 한 화면.
 * 소셜 로그인 → 가입된 계정이면 바로 next 로, 처음이면 닉네임·이름·국가 + 약관 동의 후 가입.
 * kakaoCode 가 있으면(/login/kakao 콜백) 그 코드로 바로 로그인을 이어간다.
 */
export default function LoginFlow({
  next,
  kakaoCode,
}: {
  next: string;
  kakaoCode?: string | null;
}) {
  const router = useRouter();
  const { ready, token } = useAuth();
  const [step, setStep] = useState<Step>(kakaoCode ? "working" : "choose");
  const [error, setError] = useState<string | null>(null);
  const [signupToken, setSignupToken] = useState<string | null>(null);
  const googleRef = useRef<HTMLDivElement>(null);
  const kakaoDone = useRef(false);

  // 이미 로그인 상태면 바로 이동
  useEffect(() => {
    if (ready && token && step !== "signup") router.replace(next);
  }, [ready, token, step, next, router]);

  const handleResult = useCallback(
    (data: WebLoginResult, authorization: string | null) => {
      if (data.signupRequired && data.signupToken) {
        setSignupToken(data.signupToken);
        setStep("signup");
        return;
      }
      if (!authorization) {
        setError("로그인에 실패했어요. 다시 시도해 주세요.");
        setStep("choose");
        return;
      }
      setToken(authorization);
      router.replace(next);
    },
    [next, router]
  );

  const run = useCallback(
    async (fn: () => Promise<{ data: WebLoginResult; authorization: string | null }>) => {
      setError(null);
      setStep("working");
      try {
        const { data, authorization } = await fn();
        handleResult(data, authorization);
      } catch (e) {
        setError(e instanceof Error ? e.message : "로그인에 실패했어요.");
        setStep("choose");
      }
    },
    [handleResult]
  );

  // 카카오 콜백
  useEffect(() => {
    if (!kakaoCode || kakaoDone.current) return;
    kakaoDone.current = true;
    void run(() =>
      webLogin({ platform: "KAKAO", code: kakaoCode, redirectUri: kakaoRedirectUri() })
    );
  }, [kakaoCode, run]);

  // 구글 공식 버튼을 디자인 버튼 위에 투명하게 겹친다
  useEffect(() => {
    if (step !== "choose" || !googleRef.current) return;
    mountGoogleButton(googleRef.current, (idToken) => {
      void run(() => webLogin({ platform: "GOOGLE", idToken }));
    }).catch(() => {
      /* 구글 SDK 로드 실패 — 버튼만 동작 안 함 */
    });
  }, [step, run]);

  const onKakao = () => {
    setError(null);
    try {
      startKakaoLogin(next);
    } catch (e) {
      setError(e instanceof Error ? e.message : "카카오 로그인에 실패했어요.");
    }
  };

  const onApple = async () => {
    setError(null);
    try {
      const idToken = await getAppleIdToken();
      if (!idToken) return;
      await run(() => webLogin({ platform: "APPLE", idToken }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Apple 로그인에 실패했어요.");
    }
  };

  return (
    <div className="w-auth">
      <div className="w-card w-auth-card">
        {step === "signup" && signupToken ? (
          <SignupForm
            signupToken={signupToken}
            onDone={(authorization) => {
              setToken(authorization);
              router.replace(next);
            }}
            onExpired={() => {
              setSignupToken(null);
              setStep("choose");
              setError("가입 시간이 지났어요. 다시 로그인해 주세요.");
            }}
          />
        ) : (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="w-auth-mark" src="/auth/zigg-icon.webp" alt="" />
            <h1 className="w-title">
              <span className="w-auth-accent">로그인</span> · 회원가입
            </h1>
            {next.startsWith("/auditions") && (
              <p className="w-join-note">
                오디션 지원은 ZIGG 회원만 할 수 있어요. 아래에서 로그인하거나, 처음이라면 바로 회원가입해 주세요.
                앱 설치 없이 웹에서 가입하고 지원까지 끝낼 수 있어요.
              </p>
            )}
            <p className="w-sub">
              ZIGG 앱 계정 그대로 로그인돼요.
              <br />
              처음이라면 로그인 후 바로 가입할 수 있어요.
            </p>
            <div className="w-social">
              <button
                className="w-social-btn kakao"
                onClick={onKakao}
                disabled={step === "working"}
              >
                <KakaoSymbol />
                카카오로 계속하기
              </button>
              <button
                className="w-social-btn apple"
                onClick={onApple}
                disabled={step === "working"}
              >
                <AppleSymbol />
                Apple로 계속하기
              </button>
              <div className="w-google-wrap">
                <button className="w-social-btn google" tabIndex={-1} disabled={step === "working"}>
                  <GoogleSymbol />
                  Google로 계속하기
                </button>
                <div className="w-google-overlay" ref={googleRef} />
              </div>
            </div>
            <p className={"w-msg" + (error ? " err" : "")}>
              {step === "working" ? "로그인하는 중이에요…" : error ?? " "}
            </p>
          </>
        )}
      </div>
    </div>
  );
}

function SignupForm({
  signupToken,
  onDone,
  onExpired,
}: {
  signupToken: string;
  onDone: (authorization: string) => void;
  onExpired: () => void;
}) {
  const [nickname, setNickname] = useState("");
  const [name, setName] = useState("");
  const [nationality, setNationality] = useState("KR");
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [agreePrivacy, setAgreePrivacy] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const nick = nickname.trim();
  const canSubmit =
    nick.length >= 1 && nick.length <= 20 && agreeTerms && agreePrivacy && !busy;

  const submit = async () => {
    if (!canSubmit) return;
    setBusy(true);
    setError(null);
    try {
      if (await checkNicknameTaken(nick)) {
        setError("이미 사용 중인 닉네임이에요.");
        return;
      }
      const { authorization } = await webSignup({
        signupToken,
        nickname: nick,
        name: name.trim() || undefined,
        nationality,
      });
      if (!authorization) throw new Error("가입에 실패했어요. 다시 시도해 주세요.");
      onDone(authorization);
    } catch (e) {
      if (e instanceof ApiError && e.status === 400) {
        onExpired();
        return;
      }
      if (e instanceof ApiError && e.status === 409) {
        setError("이미 사용 중인 닉네임이에요.");
        return;
      }
      setError(e instanceof Error ? e.message : "가입에 실패했어요.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <h1 className="w-title">회원가입</h1>
      <p className="w-sub">ZIGG에서 사용할 정보를 입력해 주세요. 앱에서도 같은 계정으로 로그인돼요.</p>
      <div className="w-form">
        <label className="w-field">
          <span>닉네임 *</span>
          <input
            value={nickname}
            maxLength={20}
            onChange={(e) => setNickname(e.target.value)}
            placeholder="1~20자"
          />
        </label>
        <label className="w-field">
          <span>이름</span>
          <input value={name} maxLength={50} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="w-field">
          <span>국가 *</span>
          <select value={nationality} onChange={(e) => setNationality(e.target.value)}>
            {COUNTRIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.flag} {c.nameKo}
              </option>
            ))}
          </select>
        </label>
        <label className="w-check">
          <input type="checkbox" checked={agreeTerms} onChange={(e) => setAgreeTerms(e.target.checked)} />
          <span>
            (필수) <a href="/terms" target="_blank">이용약관</a>에 동의합니다
          </span>
        </label>
        <label className="w-check">
          <input type="checkbox" checked={agreePrivacy} onChange={(e) => setAgreePrivacy(e.target.checked)} />
          <span>
            (필수) <a href="/privacy" target="_blank">개인정보 수집·이용</a>에 동의합니다
          </span>
        </label>
        <button className="w-btn primary block" disabled={!canSubmit} onClick={submit}>
          {busy ? "가입하는 중…" : "가입하고 계속하기"}
        </button>
        <p className={"w-msg" + (error ? " err" : "")}>{error ?? " "}</p>
      </div>
    </>
  );
}

// 소셜 로그인 심볼 — 강사 CMS(zigg-admin-page AuthShell)와 동일
const KakaoSymbol = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden>
    <path
      fill="#000"
      d="M12 3C6.48 3 2 6.48 2 10.77c0 2.77 1.86 5.2 4.66 6.57-.2.75-.74 2.72-.85 3.14-.13.52.19.51.4.37.17-.11 2.66-1.8 3.74-2.53.66.1 1.34.15 2.05.15 5.52 0 10-3.48 10-7.7C22 6.48 17.52 3 12 3z"
    />
  </svg>
);

const AppleSymbol = () => (
  <svg width="17" height="20" viewBox="0 0 384 470" aria-hidden>
    <path
      fill="#000"
      d="M318.7 251.2c-.6-56.7 46.3-84 48.4-85.3-26.4-38.6-67.4-43.9-82-44.5-34.9-3.5-68.1 20.6-85.8 20.6-17.7 0-45-20.1-74-19.5-38 .6-73.1 22.1-92.7 56.2-39.5 68.5-10.1 170 28.4 225.6 18.8 27.2 41.2 57.8 70.6 56.7 28.4-1.1 39.1-18.4 73.4-18.4s43.9 18.4 74 17.8c30.5-.6 49.9-27.8 68.6-55.1 21.6-31.6 30.5-62.2 31-63.8-.7-.3-59.4-22.8-59.9-90.3zM262.4 85.1c15.6-19 26.2-45.3 23.3-71.6-22.6.9-50 15.1-66.2 34-14.5 16.8-27.3 43.6-23.9 69.4 25.2 2 50.9-12.8 66.8-31.8z"
    />
  </svg>
);

const GoogleSymbol = () => (
  <svg width="19" height="19" viewBox="0 0 48 48" aria-hidden>
    <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
    <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
    <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
  </svg>
);
