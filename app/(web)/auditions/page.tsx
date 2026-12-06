"use client";

import { useEffect, useState } from "react";
import AuditionCard from "@/components/web/AuditionCard";
import { fetchOngoingAuditions, type AuditionDto } from "@/lib/web/api";

export default function AuditionsPage() {
  const [list, setList] = useState<AuditionDto[] | null>(null);

  useEffect(() => {
    fetchOngoingAuditions().then(setList);
  }, []);

  return (
    <>
      <div className="w-head">
        <div className="section-label">GODITION AUDITION</div>
        <h1 className="w-title">접수 중인 오디션</h1>
        <p className="w-sub">
          지원서와 영상을 올리고, 티켓으로 현직 트레이너의 피드백까지 받아보세요.
        </p>
      </div>
      {list === null ? (
        <div className="w-aud-grid">
          {[0, 1, 2].map((i) => (
            <div className="w-aud-card skeleton" key={i} />
          ))}
        </div>
      ) : list.length === 0 ? (
        <div className="w-empty">지금 접수 중인 오디션이 없어요. 곧 새 오디션이 열려요!</div>
      ) : (
        <div className="w-aud-grid">
          {list.map((a) => (
            <AuditionCard key={a.id} a={a} />
          ))}
        </div>
      )}
    </>
  );
}
