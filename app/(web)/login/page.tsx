"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import LoginFlow from "@/components/web/LoginFlow";
import { safeNext } from "@/lib/web/auth";

function Inner() {
  const params = useSearchParams();
  return <LoginFlow next={safeNext(params.get("next"))} />;
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="w-auth" />}>
      <Inner />
    </Suspense>
  );
}
