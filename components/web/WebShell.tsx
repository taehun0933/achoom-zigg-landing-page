"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { LangProvider } from "@/components/landing/i18n";
import { Footer } from "@/components/landing/pages";
import { AuthProvider, useAuth } from "@/lib/web/auth";

const NAV = [
  { href: "/auditions", label: "오디션 지원" },
  { href: "/tickets", label: "티켓" },
  { href: "/my", label: "내 페이지" },
];

function Header() {
  const pathname = usePathname() ?? "";
  const { ready, token, me, logout } = useAuth();
  return (
    <header className="hdr scrolled w-hdr">
      <a className="brand" href="/">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/landing/zigg-icon.webp" alt="ZIGG" />
        <b>ZIGG</b>
      </a>
      <nav className="w-nav">
        {NAV.map((n) => (
          <a
            key={n.href}
            href={n.href}
            className={"w-nav-link" + (pathname.startsWith(n.href) ? " on" : "")}
          >
            {n.label}
          </a>
        ))}
      </nav>
      {/* 로그인 상태가 정해지기 전에도 같은 폭을 차지 (헤더가 튀지 않게) */}
      <div className="w-hdr-auth">
        {!ready ? null : token ? (
          <>
            <span className="w-hdr-nick" title={me?.nickname ?? ""}>
              {me?.nickname ?? ""}
            </span>
            <button className="w-btn ghost sm" onClick={logout}>
              로그아웃
            </button>
          </>
        ) : (
          <a
            className="nav-cta"
            href={`/login?next=${encodeURIComponent(pathname || "/my")}`}
          >
            로그인 · 회원가입
          </a>
        )}
      </div>
    </header>
  );
}

/** 오디션 지원·티켓·내 페이지 공통 틀 (헤더 + 본문 + 사업자정보 푸터) */
export default function WebShell({ children }: { children: ReactNode }) {
  return (
    <LangProvider>
      <AuthProvider>
        <Header />
        <main className="w-main">
          <div className="wrap w-wrap">{children}</div>
        </main>
        <Footer />
      </AuthProvider>
    </LangProvider>
  );
}
