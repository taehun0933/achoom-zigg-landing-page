"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import LoginFlow from "@/components/web/LoginFlow";
import { safeNext } from "@/lib/web/auth";

// 카카오 인가 코드 콜백 (redirect_uri = {origin}/login/kakao, state = 로그인 후 돌아갈 경로)
function Inner() {
  const params = useSearchParams();
  const code = params.get("code");
  const next = safeNext(params.get("state"));
  if (!code) return <LoginFlow next={next} />;
  return <LoginFlow next={next} kakaoCode={code} />;
}

export default function KakaoCallbackPage() {
  return (
    <Suspense fallback={<div className="w-auth" />}>
      <Inner />
    </Suspense>
  );
}
