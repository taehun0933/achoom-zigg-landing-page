"use client";

import type { ReactNode } from "react";
import { LangProvider } from "./i18n";
import { Footer } from "./pages";
import { DownloadCTA } from "./shared";
import { POLICY_LINKS } from "./business";

/** 약관·환불·요금 등 정책 페이지 공통 틀 (헤더 + 본문 + 사업자정보 푸터) */
export default function LegalLayout({
  title,
  updated,
  current,
  children,
}: {
  title: string;
  updated?: string;
  current: string;
  children: ReactNode;
}) {
  return (
    <LangProvider>
      <header className="hdr scrolled">
        <a className="brand" href="/">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/landing/zigg-icon.webp" alt="ZIGG" />
          <b>ZIGG</b>
        </a>
        <DownloadCTA />
      </header>
      <main className="legal">
        <div className="wrap legal-wrap">
          <nav className="legal-tabs" aria-label="정책 문서">
            {POLICY_LINKS.map((l) => (
              <a
                key={l.href}
                href={l.href}
                className={l.href === current ? "on" : ""}
              >
                {l.label}
              </a>
            ))}
          </nav>
          <h1>{title}</h1>
          {updated && <p className="legal-updated">시행일: {updated}</p>}
          <div className="legal-body">{children}</div>
        </div>
      </main>
      <Footer />
    </LangProvider>
  );
}
