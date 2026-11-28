"use client";

/* ============================================================
   시안(ZIGG 2) 아이디어를 기존 보라 톤으로 옮긴 섹션들
   - PhotoWall: 히어로 배경 연습 사진 벽
   - AuditionStories: 1차 합격 사례 카드
   - TeamSpaceDemo: 스페이스 만들기 / 장면 댓글 / 팀원 피드백 / 히스토리
   - DownloadBand: 하단 앱 다운로드 밴드
   ============================================================ */

import { LINKS } from "./data";
import { useT, nl2br } from "./i18n";

const PHOTOS = Array.from(
  { length: 16 },
  (_, i) => `/zigg/rehearsal/${String(i + 1).padStart(2, "0")}.jpg`
);

/** 레인별로 순서를 고정 회전(SSR/CSR 동일 → hydration 불일치 없음) */
const LANES = Array.from({ length: 5 }, (_, lane) => {
  const shift = (lane * 5) % PHOTOS.length;
  const order = [...PHOTOS.slice(shift), ...PHOTOS.slice(0, shift)];
  return {
    photos: [...order, ...order],
    duration: 96 + lane * 13,
    delay: -lane * 17,
    reverse: lane % 2 === 1,
  };
});

export function PhotoWall() {
  return (
    <div className="pw" aria-hidden="true">
      {LANES.map((l, i) => (
        <div
          key={i}
          className="pw-lane"
          style={{
            animationDuration: `${l.duration}s`,
            animationDelay: `${l.delay}s`,
            animationDirection: l.reverse ? "reverse" : "normal",
          }}
        >
          {l.photos.map((src, j) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={j} className="pw-tile" src={src} alt="" loading={i < 3 ? "eager" : "lazy"} />
          ))}
        </div>
      ))}
    </div>
  );
}

const STORY_IMAGES = ["/zigg/notice-3.jpg", "/zigg/notice-4.jpg", "/zigg/notice-7.jpg"];

export function AuditionStories({ onMore }: { onMore?: () => void }) {
  const t = useT();
  return (
    <div className="stories">
      <div className="st-head reveal">
        <div className="section-label">STORY</div>
        <h2>{t.stories.title}</h2>
        <p>{t.stories.desc}</p>
      </div>
      <ul className="st-grid">
        {t.stories.items.map((s, i) => (
          <li key={i} className="st-card reveal">
            <a href={STORY_IMAGES[i]} target="_blank" rel="noopener noreferrer">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={STORY_IMAGES[i]} alt={`${s.title} · ${s.name}`} loading="lazy" />
              <div className="st-body">
                <span className="st-badge">{t.stories.badge}</span>
                <b>{s.title}</b>
                <span className="st-name">{s.name}</span>
                <span className="st-link">{t.stories.view} ↗</span>
              </div>
            </a>
          </li>
        ))}
      </ul>
      {onMore && (
        <div className="sec-more reveal">
          <button className="tag lg" onClick={onMore}>
            AUDITION →
          </button>
        </div>
      )}
    </div>
  );
}

export function TeamSpaceDemo({
  full = false,
  onMore,
}: {
  full?: boolean;
  onMore?: () => void;
}) {
  const t = useT();
  const d = t.tsDemo;
  return (
    <div className="tsd">
      {!full && (
        <div className="st-head reveal">
          <div className="section-label">TEAM SPACE</div>
          <h2>{d.title}</h2>
        </div>
      )}

      {/* 스페이스 만들기 — 연습 사진 위 카드 */}
      <div className="tsd-space reveal">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="tsd-bg" src="/zigg/demo-practice-1.jpg" alt="" loading="lazy" />
        <div className="tsd-form">
          <b className="tsd-form-title">{d.create.title}</b>
          <dl>
            <div>
              <dt>{d.create.nameLabel}</dt>
              <dd>{d.create.name}</dd>
            </div>
            <div>
              <dt>{d.create.scopeLabel}</dt>
              <dd>
                <span className="tsd-chip on">{d.create.private}</span>
                <span className="tsd-chip">{d.create.public}</span>
              </dd>
            </div>
            <div>
              <dt>{d.create.membersLabel}</dt>
              <dd>
                <span>{d.create.members}</span>
                <span className="tsd-btn sm">{d.create.add}</span>
              </dd>
            </div>
          </dl>
          <div className="tsd-form-foot">
            <span className="tsd-btn">{d.create.link}</span>
          </div>
        </div>
      </div>

      <div className="tsd-cards">
        <article className="tsd-card reveal">
          <h4>{d.scene.title}</h4>
          <p>{d.scene.desc}</p>
          <div className="tsd-shot">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/zigg/demo-practice-2.jpg" alt="" loading="lazy" />
            <ol className="tsd-markers">
              {d.scene.markers.map((m, i) => (
                <li key={i}>
                  <span className="tsd-time">{m.t}</span>
                  <span>
                    <b>{m.who}</b> · {m.msg}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </article>
        <article className="tsd-card reveal">
          <h4>{d.direct.title}</h4>
          <p>{d.direct.desc}</p>
          <div className="tsd-shot">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/zigg/demo-practice-3.jpg" alt="" loading="lazy" />
            <div className="tsd-chat">
              {d.direct.bubbles.map((b, i) => (
                <div key={i} className={"tsd-bubble" + (i % 2 ? " me" : "")}>
                  <span>{b.who}</span>
                  <p>{b.msg}</p>
                </div>
              ))}
            </div>
          </div>
        </article>
      </div>

      {full && (
        <article className="tsd-history reveal">
          <div>
            <div className="section-label">HISTORY</div>
            <h3>{d.history.title}</h3>
            <p>{d.history.desc}</p>
          </div>
          <div>
            <span className="tsd-hist-label">{d.history.exampleLabel}</span>
            <ol className="tsd-timeline">
              {d.history.items.map((h, i) => (
                <li key={i}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/zigg/demo-practice-${i + 1}.jpg`} alt="" loading="lazy" />
                  <div>
                    <span>{h.date}</span>
                    <b>{h.title}</b>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </article>
      )}

      {onMore && (
        <div className="sec-more reveal">
          <button className="tag lg" onClick={onMore}>
            TEAM SPACE →
          </button>
        </div>
      )}
    </div>
  );
}

export function DownloadBand() {
  const t = useT();
  return (
    <section className="dl-band" id="app-download">
      <div className="wrap">
        <h2>{t.download.title}</h2>
        <p>{nl2br(t.download.desc)}</p>
        <div className="dl-band-store">
          <a href={LINKS.appStore} target="_blank" rel="noopener noreferrer">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/appStore.webp" alt="Download on the App Store" />
          </a>
          <a href={LINKS.googlePlay} target="_blank" rel="noopener noreferrer">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/googlePlay.webp" alt="Get it on Google Play" />
          </a>
        </div>
      </div>
    </section>
  );
}
