"use client";

import AuditionCard from "./AuditionCard";
import type { AuditionDto } from "@/lib/web/api";

/** 랜딩 메인·오디션 탭의 "지금 접수 중인 오디션" — 카드의 지원 버튼은 비회원이면 로그인·가입으로 이어진다 */
export default function OngoingAuditions({ list }: { list: AuditionDto[] }) {
  if (list.length === 0) return null;
  return (
    <section className="w-landing-aud" id="apply">
      <div className="wrap">
        <div className="w-landing-aud-head">
          <div>
            <div className="section-label">NOW OPEN</div>
            <h2>지금 접수 중인 오디션</h2>
          </div>
          <a className="w-link" href="/auditions">전체 보기 →</a>
        </div>
        <div className="w-aud-grid">
          {list.slice(0, 3).map((a) => (
            <AuditionCard key={a.id} a={a} />
          ))}
        </div>
      </div>
    </section>
  );
}
