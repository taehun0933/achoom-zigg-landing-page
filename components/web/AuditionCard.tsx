"use client";

import type { AuditionDto } from "@/lib/web/api";
import { ddayLabel, fmtDate } from "@/lib/web/format";

/** 접수중 오디션 카드 — 랜딩·오디션 목록 공용. 카드 높이 고정(제목·자격 줄은 말줄임) */
export default function AuditionCard({ a }: { a: AuditionDto }) {
  const href = `/auditions/${a.id}/apply`;
  return (
    <div className="w-aud-card">
      <a className="w-aud-thumb" href={href}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={a.thumbnail?.imageKey} alt={a.title} loading="lazy" />
        <span className="w-aud-dday">{ddayLabel(a.endDate, a.isAlwaysOn)}</span>
      </a>
      <div className="w-aud-body">
        <div className="w-aud-company" title={a.company}>{a.company}</div>
        <div className="w-aud-title" title={a.title}>{a.title}</div>
        <div className="w-aud-meta">
          {a.isAlwaysOn ? "상시 접수" : `${fmtDate(a.startDate)} ~ ${fmtDate(a.endDate)}`}
          <span>지원 {a.applicationCount.toLocaleString("ko-KR")}명</span>
        </div>
        <a className="w-btn primary block" href={href}>
          오디션 지원하러 가기
        </a>
      </div>
    </div>
  );
}
