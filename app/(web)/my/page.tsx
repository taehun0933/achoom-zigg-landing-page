"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  fetchMyApplications,
  fetchMyAuditions,
  fetchMyFeedbacks,
  fetchRemainTickets,
  fetchTicketLogs,
  type ApplicationDto,
  type AuditionDto,
  type FeedbackDto,
  type RemainTickets,
  type TicketLogDto,
  type TicketLogType,
} from "@/lib/web/api";
import { useAuth } from "@/lib/web/auth";
import { getCountryByCode } from "@/lib/web/countries";
import { fmtDate, fmtDateTime } from "@/lib/web/format";

const LOG_TABS: { key: string; label: string; types: TicketLogType[] }[] = [
  { key: "in", label: "받은 내역", types: ["PURCHASE", "AUDITION_CANCEL", "REFUND", "ADMIN_ADJUSTMENT", "CHALLENGE_REWARD"] },
  { key: "out", label: "사용 내역", types: ["USE", "BOOST_USE"] },
];
const LOG_LABEL: Record<TicketLogType, string> = {
  PURCHASE: "구매",
  USE: "오디션 피드백 사용",
  BOOST_USE: "릴스 부스팅 사용",
  AUDITION_CANCEL: "지원 취소 반환",
  REFUND: "환불",
  ADMIN_ADJUSTMENT: "운영 지급·조정",
  CHALLENGE_REWARD: "챌린지 보상",
};
const FEEDBACK_LABEL = { NONE: "피드백 미신청", BASIC: "일반 피드백", ADVANCED: "고급 피드백" } as const;

export default function MyPage() {
  const router = useRouter();
  const { ready, token, me } = useAuth();

  useEffect(() => {
    if (ready && !token) router.replace(`/login?next=${encodeURIComponent("/my")}`);
  }, [ready, token, router]);

  if (!ready || !token) return <div className="w-card w-state">불러오는 중이에요…</div>;

  const country = getCountryByCode(me?.nationality);
  return (
    <>
      <div className="w-head">
        <div className="section-label">MY PAGE</div>
        <h1 className="w-title">{me?.nickname ? `${me.nickname}님` : "내 페이지"}</h1>
        <p className="w-sub" title={me?.name ?? ""}>
          {me ? `${me.name ?? "이름 미입력"} · ${country ? `${country.flag} ${country.nameKo}` : "국가 미입력"}` : " "}
        </p>
      </div>
      <TicketSection />
      <AuditionSection />
    </>
  );
}

/* ---------------- 티켓 ---------------- */
function TicketSection() {
  const [remain, setRemain] = useState<RemainTickets | null>(null);
  const [tab, setTab] = useState(LOG_TABS[0].key);
  const [logs, setLogs] = useState<Record<string, TicketLogDto[] | null>>({});

  useEffect(() => {
    fetchRemainTickets().then(setRemain).catch(() => setRemain(null));
  }, []);

  useEffect(() => {
    if (logs[tab] !== undefined) return;
    const t = LOG_TABS.find((x) => x.key === tab)!;
    setLogs((p) => ({ ...p, [tab]: null }));
    Promise.all(t.types.map((type) => fetchTicketLogs(type).catch(() => [] as TicketLogDto[]))).then((rs) => {
      const merged = rs.flat().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      setLogs((p) => ({ ...p, [tab]: merged }));
    });
  }, [tab, logs]);

  const list = logs[tab];
  return (
    <section className="w-card">
      <div className="w-sec-row">
        <h2 className="w-sec">내 티켓</h2>
        <a className="w-btn primary sm" href="/tickets">티켓 구매</a>
      </div>
      <div className="w-balance inner">
        <div><span>실버 티켓</span><b>{remain ? `${remain.silverTicketAmount}장` : "—"}</b></div>
        <div><span>브론즈 티켓</span><b>{remain ? `${remain.bronzeTicketAmount}장` : "—"}</b></div>
      </div>
      <div className="w-tabs">
        {LOG_TABS.map((t) => (
          <button key={t.key} className={tab === t.key ? "on" : ""} onClick={() => setTab(t.key)}>{t.label}</button>
        ))}
      </div>
      {/* 탭을 바꿔도 높이 고정 — 안쪽 스크롤 */}
      <div className="w-log-box">
        {list == null ? (
          <div className="w-dim center">불러오는 중…</div>
        ) : list.length === 0 ? (
          <div className="w-dim center">내역이 없어요.</div>
        ) : (
          list.map((l) => (
            <div className="w-log" key={`${l.type}-${l.id}`}>
              <div className="w-log-main">
                <b>{LOG_LABEL[l.type] ?? l.type}</b>
                <span title={l.audition?.title ?? l.ticket.name}>{l.audition?.title ?? l.ticket.name}</span>
              </div>
              <div className="w-log-side">
                <b className={tab === "out" ? "minus" : "plus"}>
                  {tab === "out" ? "-" : "+"}{Math.abs(l.usedAmount)}장
                  <small>{l.ticket.ticketType === "BRONZE" ? " 브론즈" : " 실버"}</small>
                </b>
                <span>{fmtDateTime(l.createdAt)}</span>
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}

/* ---------------- 지원한 오디션 · 피드백 ---------------- */
function AuditionSection() {
  const [list, setList] = useState<AuditionDto[] | null>(null);
  const [selected, setSelected] = useState<number | null>(null);

  useEffect(() => {
    fetchMyAuditions()
      .then((l) => {
        setList(l);
        if (l.length) setSelected(l[0].id);
      })
      .catch(() => setList([]));
  }, []);

  return (
    <section className="w-card">
      <div className="w-sec-row">
        <h2 className="w-sec">지원한 오디션 · 피드백</h2>
        <a className="w-link" href="/auditions">오디션 더 보기</a>
      </div>
      {list === null ? (
        <div className="w-my-aud"><div className="w-dim center">불러오는 중…</div></div>
      ) : list.length === 0 ? (
        <div className="w-my-aud empty">
          <div className="w-dim center">
            아직 지원한 오디션이 없어요.
            <br />
            <a className="w-btn primary sm" href="/auditions">접수 중인 오디션 보기</a>
          </div>
        </div>
      ) : (
        <div className="w-my-aud">
          <div className="w-my-aud-list">
            {list.map((a) => (
              <button key={a.id} className={"w-my-aud-item" + (selected === a.id ? " on" : "")} onClick={() => setSelected(a.id)}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={a.thumbnail?.imageKey} alt="" loading="lazy" />
                <div>
                  <b title={a.title}>{a.title}</b>
                  <span>{a.company} · ~{fmtDate(a.endDate)}</span>
                </div>
              </button>
            ))}
          </div>
          <div className="w-my-aud-detail">
            {selected != null && <AuditionDetail key={selected} audition={list.find((a) => a.id === selected)!} />}
          </div>
        </div>
      )}
    </section>
  );
}

function AuditionDetail({ audition }: { audition: AuditionDto }) {
  const [app, setApp] = useState<ApplicationDto | null | undefined>(undefined);
  const [feedbacks, setFeedbacks] = useState<FeedbackDto[] | null>(null);
  const videoRefs = useRef<Record<number, HTMLVideoElement | null>>({});

  useEffect(() => {
    fetchMyApplications(audition.id)
      .then((l) => setApp(l.find((x) => !x.deletedAt) ?? l[0] ?? null))
      .catch(() => setApp(null));
    fetchMyFeedbacks(audition.id).then(setFeedbacks).catch(() => setFeedbacks([]));
  }, [audition.id]);

  if (app === undefined || feedbacks === null) return <div className="w-dim center">불러오는 중…</div>;

  const type = app?.feedbackType ?? (app?.acceptFeedback ? "BASIC" : "NONE");
  const seek = (videoId: number, ms: number) => {
    const v = videoRefs.current[videoId];
    if (!v) return;
    v.currentTime = ms / 1000;
    v.scrollIntoView({ behavior: "smooth", block: "center" });
    void v.play().catch(() => {});
  };

  return (
    <div className="w-detail">
      <h3>{audition.title}</h3>
      <div className="w-aud-meta">
        <span className="w-pill">{FEEDBACK_LABEL[type]}</span>
        {app ? `지원일 ${fmtDateTime(app.createdAt)}` : ""}
      </div>

      {app && app.videos.length > 0 && (
        <div className="w-detail-videos">
          {app.videos.map((v, i) => (
            <video
              key={v.videoId ?? i}
              ref={(el) => {
                if (v.videoId != null) videoRefs.current[v.videoId] = el;
              }}
              src={v.videoUrl}
              poster={v.thumbnailUrl ?? undefined}
              controls
              preload="none"
              playsInline
            />
          ))}
        </div>
      )}

      {type === "NONE" ? (
        <p className="w-dim">이 오디션은 피드백 없이 지원했어요.</p>
      ) : feedbacks.length === 0 ? (
        <p className="w-dim">
          트레이너 피드백을 준비하고 있어요. 오디션 마감 후 피드백이 공개되면 여기서 확인할 수 있어요.
        </p>
      ) : (
        feedbacks.map((f) => <FeedbackCard key={f.id} f={f} onSeek={seek} />)
      )}
    </div>
  );
}

function FeedbackCard({ f, onSeek }: { f: FeedbackDto; onSeek: (videoId: number, ms: number) => void }) {
  const avg = new Map((f.peerAverages ?? []).map((p) => [p.feedbackItemId, p.average]));
  const mmss = (ms: number) => {
    const s = Math.floor(ms / 1000);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  };
  return (
    <div className="w-feedback">
      <div className="w-feedback-head">
        <b>{f.reviewer?.nickname ?? f.reviewer?.name ?? "트레이너"}</b>
        <span>{fmtDateTime(f.createdAt)}</span>
      </div>
      {f.itemScores && f.itemScores.length > 0 && (
        <div className="w-scores">
          {f.itemScores.map((s) => {
            const a = avg.get(s.feedbackItemId);
            return (
              <div className="w-score" key={s.feedbackItemId}>
                <span title={s.name}>{s.name}</span>
                <div className="w-score-bar">
                  <i style={{ width: `${(s.score / 5) * 100}%` }} />
                  {a != null && <em style={{ left: `${(a / 5) * 100}%` }} title={`지원자 평균 ${a.toFixed(1)}`} />}
                </div>
                <b>{s.score}</b>
              </div>
            );
          })}
          {avg.size > 0 && <p className="w-dim small">세로선은 같은 분야 지원자 평균이에요.</p>}
        </div>
      )}
      <p className="w-feedback-text">{f.textReview}</p>
      {f.pins && f.pins.length > 0 && (
        <div className="w-pins">
          <div className="w-dim small">장면별 코멘트 (누르면 영상이 그 장면으로 이동해요)</div>
          {f.pins.map((p) => (
            <button key={p.id} className="w-pin" onClick={() => onSeek(p.videoId, p.positionMs)}>
              <b>{mmss(p.positionMs)}</b>
              <span>{p.message}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
