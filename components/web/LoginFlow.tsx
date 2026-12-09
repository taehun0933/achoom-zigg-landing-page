"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ApiError,
  checkNicknameTaken,
  setToken,
  webIdLogin,
  webIdSignup,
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
import {
  AppleSymbol,
  GoogleSymbol,
  KakaoSymbol,
  OAuthLoading,
  PhotoWall,
  type OAuthPlatform,
} from "@/components/web/AuthVisuals";

type Step = "choose" | "working" | "signup" | "idSignup";

/**
 * 로그인 · 회원가입 한 화면.
 * 소셜 로그인 → 가입된 계정이면 바로 next 로, 처음이면 닉네임·이름·국가 + 약관 동의 후 가입.
 * 아이디(또는 이메일)·비밀번호 로그인·회원가입도 같은 화면에서 (PG 심사 테스트 계정 등).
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
  // 소셜 로그인 진행 오버레이 (강사 CMS 와 동일)
  const [loading, setLoading] = useState<{ platform: OAuthPlatform; message?: string } | null>(
    kakaoCode ? { platform: "KAKAO" } : null
  );

  // 이미 로그인 상태면 바로 이동
  useEffect(() => {
    if (ready && token && step !== "signup" && step !== "idSignup") router.replace(next);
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
    async (
      platform: OAuthPlatform,
      fn: () => Promise<{ data: WebLoginResult; authorization: string | null }>
    ) => {
      setError(null);
      setStep("working");
      setLoading({ platform });
      try {
        const { data, authorization } = await fn();
        handleResult(data, authorization);
        // 가입 단계로 넘어가거나 실패하면 오버레이를 닫는다 (성공 시엔 이동할 때까지 유지)
        if (!authorization || data.signupRequired) setLoading(null);
      } catch (e) {
        setError(e instanceof Error ? e.message : "로그인에 실패했어요.");
        setStep("choose");
        setLoading(null);
      }
    },
    [handleResult]
  );

  // 카카오 콜백
  useEffect(() => {
    if (!kakaoCode || kakaoDone.current) return;
    kakaoDone.current = true;
    void run("KAKAO", () =>
      webLogin({ platform: "KAKAO", code: kakaoCode, redirectUri: kakaoRedirectUri() })
    );
  }, [kakaoCode, run]);

  // 카카오로 이동했다가 뒤로가기(bfcache)로 돌아오면 오버레이가 남지 않게
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => {
      if (e.persisted) setLoading(null);
    };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);

  // 구글 공식 버튼을 디자인 버튼 위에 투명하게 겹친다
  useEffect(() => {
    if (step !== "choose" || !googleRef.current) return;
    mountGoogleButton(googleRef.current, (idToken) => {
      void run("GOOGLE", () => webLogin({ platform: "GOOGLE", idToken }));
    }).catch(() => {
      /* 구글 SDK 로드 실패 — 버튼만 동작 안 함 */
    });
  }, [step, run]);

  const onKakao = () => {
    setError(null);
    try {
      setLoading({
        platform: "KAKAO",
        message: "카카오 로그인 화면으로 이동하고 있어요.\n잠시만 기다려 주세요.",
      });
      startKakaoLogin(next);
    } catch (e) {
      setLoading(null);
      setError(e instanceof Error ? e.message : "카카오 로그인에 실패했어요.");
    }
  };

  const onApple = async () => {
    setError(null);
    setLoading({ platform: "APPLE", message: "열린 Apple 로그인 창에서 계속해 주세요." });
    try {
      const idToken = await getAppleIdToken();
      if (!idToken) {
        setLoading(null); // 팝업 닫음
        return;
      }
      await run("APPLE", () => webLogin({ platform: "APPLE", idToken }));
    } catch (e) {
      setLoading(null);
      setError(e instanceof Error ? e.message : "Apple 로그인에 실패했어요.");
    }
  };

  return (
    <div className="w-auth">
      <PhotoWall />
      <div className="w-card w-auth-card">
        {step === "idSignup" ? (
          <IdSignupForm
            onDone={(authorization) => {
              setToken(authorization);
              router.replace(next);
            }}
            onBack={() => {
              setError(null);
              setStep("choose");
            }}
          />
        ) : step === "signup" && signupToken ? (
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

            <div className="w-divider">
              <span>또는 아이디로 로그인</span>
            </div>
            <IdLoginForm
              disabled={step === "working"}
              onDone={(authorization) => {
                setToken(authorization);
                router.replace(next);
              }}
            />
            <div className="w-id-join">
              아직 계정이 없나요?{" "}
              <button
                type="button"
                className="w-link"
                onClick={() => {
                  setError(null);
                  setStep("idSignup");
                }}
              >
                아이디로 회원가입 ›
              </button>
            </div>
          </>
        )}
      </div>
      {loading && <OAuthLoading platform={loading.platform} message={loading.message} />}
    </div>
  );
}

function IdLoginForm({
  disabled,
  onDone,
}: {
  disabled: boolean;
  onDone: (authorization: string) => void;
}) {
  const [loginId, setLoginId] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || !loginId.trim() || !password) return;
    setBusy(true);
    setError(null);
    try {
      const { authorization } = await webIdLogin({ loginId: loginId.trim(), password });
      if (!authorization) throw new Error("로그인에 실패했어요. 다시 시도해 주세요.");
      onDone(authorization);
    } catch (err) {
      setError(err instanceof Error ? err.message : "로그인에 실패했어요.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="w-form w-id-form" onSubmit={submit}>
      <label className="w-field">
        <span>아이디 또는 이메일</span>
        <input
          value={loginId}
          onChange={(e) => setLoginId(e.target.value)}
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="아이디 또는 이메일"
        />
      </label>
      <label className="w-field">
        <span>비밀번호</span>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          placeholder="비밀번호"
        />
      </label>
      <button
        type="submit"
        className="w-btn primary block"
        disabled={disabled || busy || !loginId.trim() || !password}
      >
        {busy ? "로그인하는 중…" : "로그인"}
      </button>
      <p className={"w-msg" + (error ? " err" : "")}>{error ?? " "}</p>
    </form>
  );
}

const LOGIN_ID_RE = /^[A-Za-z0-9][A-Za-z0-9._@-]{3,49}$/;

function IdSignupForm({
  onDone,
  onBack,
}: {
  onDone: (authorization: string) => void;
  onBack: () => void;
}) {
  const [loginId, setLoginId] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [nickname, setNickname] = useState("");
  const [name, setName] = useState("");
  const [nationality, setNationality] = useState("KR");
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [agreePrivacy, setAgreePrivacy] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const id = loginId.trim();
  const nick = nickname.trim();
  const idOk = LOGIN_ID_RE.test(id);
  const pwOk = password.length >= 8;
  const confirmOk = password === passwordConfirm;
  const hint = !id
    ? " "
    : !idOk
      ? "아이디는 영문·숫자로 시작하는 4~50자(영문·숫자·. _ - @)예요."
      : password && !pwOk
        ? "비밀번호는 8자 이상으로 입력해 주세요."
        : passwordConfirm && !confirmOk
          ? "비밀번호가 서로 달라요."
          : " ";
  const canSubmit =
    idOk && pwOk && confirmOk && nick.length >= 1 && nick.length <= 20 && agreeTerms && agreePrivacy && !busy;

  const submit = async () => {
    if (!canSubmit) return;
    setBusy(true);
    setError(null);
    try {
      if (await checkNicknameTaken(nick)) {
        setError("이미 사용 중인 닉네임이에요.");
        return;
      }
      const { authorization } = await webIdSignup({
        loginId: id,
        password,
        passwordConfirm,
        nickname: nick,
        name: name.trim() || undefined,
        nationality,
      });
      if (!authorization) throw new Error("가입에 실패했어요. 다시 시도해 주세요.");
      onDone(authorization);
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) {
        setError("이미 사용 중인 아이디 또는 닉네임이에요.");
        return;
      }
      setError(e instanceof Error ? e.message : "가입에 실패했어요.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <h1 className="w-title">아이디로 회원가입</h1>
      <p className="w-sub">아이디(또는 이메일)와 비밀번호로 ZIGG 계정을 만들어요.</p>
      <div className="w-form">
        <label className="w-field">
          <span>아이디 또는 이메일 *</span>
          <input
            value={loginId}
            maxLength={50}
            onChange={(e) => setLoginId(e.target.value)}
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="영문·숫자 4자 이상, 또는 이메일"
          />
        </label>
        <label className="w-field">
          <span>비밀번호 *</span>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
            placeholder="8자 이상"
          />
        </label>
        <label className="w-field">
          <span>비밀번호 확인 *</span>
          <input
            type="password"
            value={passwordConfirm}
            onChange={(e) => setPasswordConfirm(e.target.value)}
            autoComplete="new-password"
          />
        </label>
        <p className="w-hint">{hint}</p>
        <label className="w-field">
          <span>닉네임 *</span>
          <input value={nickname} maxLength={20} onChange={(e) => setNickname(e.target.value)} placeholder="1~20자" />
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
        <button type="button" className="w-link w-id-back" onClick={onBack}>
          ‹ 로그인으로 돌아가기
        </button>
      </div>
    </>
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

