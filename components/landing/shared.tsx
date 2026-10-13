"use client";

import {
  useEffect,
  useRef,
  useState,
  useCallback,
  type RefObject,
} from "react";
import { LINKS, type BannerDto, type ChallengeBannerDto } from "./data";
import { useT } from "./i18n";

/* ============================================================
   앱 다운로드 CTA — 플랫폼 인식
   iOS → App Store, Android → Play Store, 데스크탑 → 둘 다 선택
   ============================================================ */
export function DownloadCTA() {
  const t = useT();
  const [platform, setPlatform] = useState<"ios" | "android" | "desktop">(
    "desktop"
  );
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ua = navigator.userAgent || "";
    const isIOS =
      /iPhone|iPad|iPod/i.test(ua) ||
      // iPadOS 13+ 는 Mac 으로 위장 + 터치 지원
      (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    if (isIOS) setPlatform("ios");
    else if (/Android/i.test(ua)) setPlatform("android");
    else setPlatform("desktop");
  }, []);

  // 바깥 클릭 시 닫기
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  if (platform === "ios") {
    return (
      <a
        className="nav-cta"
        href={LINKS.appStore}
        target="_blank"
        rel="noopener noreferrer"
      >
        {t.nav.download}
      </a>
    );
  }
  if (platform === "android") {
    return (
      <a
        className="nav-cta"
        href={LINKS.googlePlay}
        target="_blank"
        rel="noopener noreferrer"
      >
        {t.nav.download}
      </a>
    );
  }
  // 데스크탑 → 선택 메뉴
  return (
    <div className="dl-wrap" ref={wrapRef}>
      <button
        className="nav-cta"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
      >
        {t.nav.download}
      </button>
      {open && (
        <div className="dl-menu" role="menu">
          <a
            href={LINKS.appStore}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setOpen(false)}
          >
            <b>iOS</b> App Store
          </a>
          <a
            href={LINKS.googlePlay}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setOpen(false)}
          >
            <b>Android</b> Google Play
          </a>
        </div>
      )}
    </div>
  );
}

/* ---------- scroll reveal hook ---------- */
export function useReveal(): RefObject<HTMLDivElement> {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const nodes = el.querySelectorAll<HTMLElement>(".reveal");
    const io = new IntersectionObserver(
      (ents) =>
        ents.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            io.unobserve(e.target);
          }
        }),
      { threshold: 0.12 }
    );
    nodes.forEach((n) => io.observe(n));
    // safety net: never leave content hidden if IO doesn't fire
    const fallback = setTimeout(
      () => nodes.forEach((n) => n.classList.add("in")),
      1600
    );
    return () => {
      io.disconnect();
      clearTimeout(fallback);
    };
  });
  return ref;
}

/* ---------- ZIGG · GODITION marquee ---------- */
export function Marquee({ blue = false }: { blue?: boolean }) {
  const items = [];
  for (let i = 0; i < 14; i++) {
    items.push(
      <span key={"z" + i} className="z">
        ZIGG
      </span>
    );
    items.push(
      <span key={"g" + i} className="g">
        GODITION
      </span>
    );
  }
  return (
    <div className={"marquee" + (blue ? " blue" : "")}>
      <div className="marquee-track">{items}</div>
    </div>
  );
}

/* ---------- GODITION lockup (ZIGG x GODITION) ---------- */
export function Lockup() {
  return (
    <div className="lockup">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="z" src="/landing/zigg-icon.webp" alt="ZIGG" />
      <span className="x">✕</span>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="god" src="/landing/godition-text.svg" alt="GODITION" />
    </div>
  );
}

/* ---------- kinetic heading "AUDITION with GODITION" ---------- */
export function Kinetic({ w1, w2 }: { w1: string; w2: string }) {
  return (
    <h2 className="kinetic">
      <span className="streak" style={{ top: "18%", width: 70, opacity: 0.8 }} />
      <span
        className="streak"
        style={{ top: "62%", width: 46, left: -28, opacity: 0.5 }}
      />
      <span className="w1">{w1}</span>
      <span className="with">with</span>
      <span className="w2">{w2}</span>
    </h2>
  );
}

/* ============================================================
   NOTICE CAROUSEL — banner images from /api/v0/notices/banners
   (모든 배너를 풀카드 슬라이드로 노출)
   ============================================================ */
/**
 * 양끝에 clone 을 둔 무한 가로 슬라이드 상태 (공지·챌린지 캐러셀 공용).
 * 트랙은 [마지막 clone, ...items, 첫 clone] 이고 실제 0번은 위치 1번.
 */
function useLoopCarousel<T>(items: T[]) {
  const [paused, setPaused] = useState(false);
  const [pos, setPos] = useState(1);
  const [anim, setAnim] = useState(true);
  // 전환 중에는 입력을 잠가 clone 범위를 넘어 빈 슬라이드로 가는 것을 방지
  const lock = useRef(false);

  const n = items.length;
  const realIdx = n > 0 ? ((((pos - 1) % n) + n) % n) : 0;
  const slides = n > 0 ? [items[n - 1], ...items, items[0]] : [];

  const step = useCallback((next: number | ((p: number) => number)) => {
    if (lock.current) return;
    lock.current = true;
    setAnim(true);
    setPos(next);
  }, []);
  const move = useCallback((d: number) => step((p) => p + d), [step]);
  const goReal = useCallback((i: number) => step(i + 1), [step]);

  // autoplay (마우스 오버 시 일시정지)
  useEffect(() => {
    if (n <= 1 || paused) return;
    const id = setInterval(() => {
      if (lock.current) return;
      lock.current = true;
      setAnim(true);
      setPos((p) => p + 1);
    }, 5500);
    return () => clearInterval(id);
  }, [n, paused]);

  // 전환 시간이 지나면 잠금 해제. clone 위치면 애니메이션 없이 실제 위치로 스냅.
  useEffect(() => {
    if (!lock.current) return;
    const t = setTimeout(() => {
      if (pos === n + 1) {
        setAnim(false);
        setPos(1);
      } else if (pos === 0) {
        setAnim(false);
        setPos(n);
      }
      lock.current = false;
    }, 640);
    return () => clearTimeout(t);
  }, [pos, n]);

  // 스냅(애니메이션 off) 후 다음 프레임에 다시 애니메이션 활성화
  useEffect(() => {
    if (anim) return;
    const id = requestAnimationFrame(() =>
      requestAnimationFrame(() => setAnim(true))
    );
    return () => cancelAnimationFrame(id);
  }, [anim]);

  const trackStyle = {
    transform: `translateX(-${pos * 100}%)`,
    transition: anim ? undefined : "none",
  };

  return { n, realIdx, slides, move, goReal, setPaused, trackStyle };
}

export function NoticeCarousel({ banners }: { banners: BannerDto[] }) {
  const t = useT();
  const ref = useReveal();
  const { n, realIdx, slides, move, goReal, setPaused, trackStyle } =
    useLoopCarousel(banners);

  return (
    <section className="notice" ref={ref}>
      <div className="wrap">
        <div className="notice-head reveal">
          <div>
            <span className="live-dot">
              <i />
              LIVE
            </span>
            <h2>
              {t.notice.newsLead}
              <span className="x">{t.notice.newsAccent}</span>
            </h2>
          </div>
          {n > 1 && (
            <div className="nc-arrows">
              <button onClick={() => move(-1)} aria-label="이전">
                ‹
              </button>
              <button onClick={() => move(1)} aria-label="다음">
                ›
              </button>
            </div>
          )}
        </div>

        <div
          className="nc-stage reveal"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
        >
          {n === 0 ? (
            <div className="nc-skeleton">{t.notice.loading}</div>
          ) : (
            <>
              <div className="nc-card">
                <div className="nc-track" style={trackStyle}>
                  {slides.map((b, i) => (
                    <BannerSlide key={i} banner={b} />
                  ))}
                </div>
              </div>
              <div className="nc-controls">
                <div className="nc-dots">
                  {banners.map((b, i) => (
                    <b
                      key={b.noticeId}
                      className={i === realIdx ? "on" : ""}
                      onClick={() => goReal(i)}
                    />
                  ))}
                </div>
                <span className="nc-date">
                  {realIdx + 1} / {n}
                </span>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

function BannerSlide({ banner }: { banner: BannerDto }) {
  const url = banner.bannerImage.onClickUrl;
  const inner = (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img src={banner.bannerImage.imageKey} alt="ZIGG 공지 배너" />
  );
  return url ? (
    <a
      className="nc-slide"
      href={url}
      target="_blank"
      rel="noopener noreferrer"
    >
      {inner}
    </a>
  ) : (
    <div className="nc-slide">{inner}</div>
  );
}

/* ============================================================
   AUDITION banner cards — image-only banners (합격자 발표 등)
   ============================================================ */
export function AuditionBanners({ banners }: { banners: BannerDto[] }) {
  const t = useT();
  if (banners.length === 0) {
    return (
      <div className="aud-cards reveal">
        <div className="nc-skeleton" style={{ flex: 1 }}>
          {t.audition.bannerEmpty}
        </div>
      </div>
    );
  }
  // duplicate for seamless marquee loop
  const loop = [...banners, ...banners];
  return (
    <div className="aud-cards reveal">
      <div className="aud-track">
        {loop.map((b, i) => {
          const url = b.bannerImage.onClickUrl;
          const card = (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img src={b.bannerImage.imageKey} alt="오디션 합격자 발표" />
          );
          return url ? (
            <a
              key={i}
              className="pass-card clickable"
              href={url}
              target="_blank"
              rel="noopener noreferrer"
            >
              {card}
            </a>
          ) : (
            <div key={i} className="pass-card">
              {card}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ============================================================
   CHALLENGE carousel — /api/v1/challenges/banners
   공지 캐러셀과 같은 한 장씩 넘기는 슬라이드. 배너는 앱과 같은 16:5.
   ============================================================ */

/** 백엔드 LocalDateTime 은 UTC 벽시계 — "Z" 를 붙여 파싱 */
function fmtDate(iso: string) {
  const d = new Date(iso.endsWith("Z") ? iso : iso + "Z");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}.${mm}.${dd}`;
}

export function ChallengeCarousel({
  banners,
}: {
  banners: ChallengeBannerDto[];
}) {
  const t = useT();
  const { n, realIdx, slides, move, goReal, setPaused, trackStyle } =
    useLoopCarousel(banners);

  return (
    <div
      className="nc-stage chl-carousel"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="nc-card">
        <div className="nc-track" style={trackStyle}>
          {slides.map((c, i) => (
            <div key={i} className="nc-slide chl-slide">
              <div className="chl-slide-img">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={c.bannerImageUrl} alt={c.title} />
              </div>
              <div className="chl-slide-body">
                <span className={"chl-status " + c.status.toLowerCase()}>
                  {t.challenge.status[c.status]}
                </span>
                <b>{c.title}</b>
                <span className="chl-slide-meta">
                  {fmtDate(c.startAt)} – {fmtDate(c.endAt)}
                  {c.reelCount > 0 &&
                    ` · ${t.challenge.reelCount.replace(
                      "{{count}}",
                      c.reelCount.toLocaleString("en-US")
                    )}`}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
      {n > 1 && (
        <div className="nc-controls">
          <div className="nc-dots">
            {banners.map((c, i) => (
              <b
                key={c.id}
                className={i === realIdx ? "on" : ""}
                onClick={() => goReal(i)}
              />
            ))}
          </div>
          <div className="chl-controls-right">
            <span className="nc-date">
              {realIdx + 1} / {n}
            </span>
            <div className="nc-arrows">
              <button onClick={() => move(-1)} aria-label="이전">
                ‹
              </button>
              <button onClick={() => move(1)} aria-label="다음">
                ›
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
