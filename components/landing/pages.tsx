"use client";

import {
  useReveal,
  Marquee,
  Lockup,
  Kinetic,
  NoticeCarousel,
  AuditionBanners,
  ChallengeCarousel,
} from "./shared";
import {
  PhotoWall,
  AuditionStories,
  TeamSpaceDemo,
  DownloadBand,
} from "./sections";
import {
  KEYFUNC_IMAGES,
  LINKS,
  type BannerDto,
  type ChallengeBannerDto,
  type PublicStats,
  type Tab,
} from "./data";
import { useT, nl2br } from "./i18n";
import { BUSINESS, POLICY_LINKS } from "./business";
import OngoingAuditions from "@/components/web/OngoingAuditions";
import type { AuditionDto } from "@/lib/web/api";

function fmt(n: number | null | undefined) {
  if (n == null) return "—";
  return n.toLocaleString("en-US");
}

/* ---------------- MAIN ---------------- */
export function MainPage({
  banners,
  challengeBanners,
  ongoingAuditions = [],
  go,
}: {
  banners: BannerDto[];
  challengeBanners: ChallengeBannerDto[];
  ongoingAuditions?: AuditionDto[];
  go: (t: Tab) => void;
}) {
  const t = useT();
  const ref = useReveal();
  return (
    <div className="page" ref={ref}>
      {/* HERO — 연습 사진 벽 + 보라 오버레이 */}
      <section className="hero hero-wall">
        <PhotoWall />
        <div className="hero-wall-shade" />
        <div className="hero-wall-copy">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="zmark" src="/landing/zigg-icon.webp" alt="ZIGG" />
          <div className="kick">{t.hero.kick}</div>
          <h1>
            {t.hero.h1Lead}
            <br />
            <span className="accent">{t.hero.h1Accent}</span>
            {t.hero.h1Tail}
          </h1>
          <p className="sub">{nl2br(t.hero.sub)}</p>
          <div className="hero-tags">
            <button className="tag" onClick={() => go("teamspace")}>
              TEAM SPACE
            </button>
            <button className="tag" onClick={() => go("audition")}>
              AUDITION
            </button>
            <button
              className="tag"
              onClick={() =>
                document
                  .getElementById("challenge")
                  ?.scrollIntoView({ behavior: "smooth", block: "start" })
              }
            >
              CHALLENGE
            </button>
          </div>
          {/* 웹에서 바로 오디션 지원 (비회원은 로그인·가입 후 지원서로) */}
          <a className="w-hero-apply" href="/auditions">
            오디션 지원하러 가기 →
          </a>
        </div>
      </section>

      <Marquee />

      {/* NOTICE (API) — directly below hero */}
      <NoticeCarousel banners={banners} />

      {/* 접수 중 오디션 → 웹에서 바로 지원 */}
      <OngoingAuditions list={ongoingAuditions} />

      {/* SERVICE — 가운데 정렬 소개 */}
      <section className="svc svc-center">
        <div className="wrap">
          <div className="section-label reveal">{t.service.eyebrow}</div>
          <h2 className="reveal">{nl2br(t.service.title)}</h2>
          <p className="hl reveal">{t.service.lead}</p>
          <p className="reveal">{nl2br(t.service.body)}</p>
          <p className="reveal">
            <span className="blue">{t.service.p3}</span>
          </p>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <AuditionStories onMore={() => go("audition")} />
        </div>
      </section>

      <section className="section tsd-section">
        <div className="wrap">
          <TeamSpaceDemo onMore={() => go("teamspace")} />
        </div>
      </section>

      <ChallengeTeaser banners={challengeBanners} />
      <DownloadBand />
      <Footer go={go} />
    </div>
  );
}

/* ---------------- AUDITION ---------------- */
export function AuditionPage({
  banners,
  stats,
  ongoingAuditions = [],
  go,
}: {
  banners: BannerDto[];
  stats: PublicStats | null;
  ongoingAuditions?: AuditionDto[];
  go?: (t: Tab) => void;
}) {
  const t = useT();
  const ref = useReveal();
  return (
    <div className="page" ref={ref}>
      <section className="aud">
        <div className="wrap">
          <div className="ph">
            <Lockup />
            <Kinetic w1="AUDITION" w2="GODITION" />
            <div className="ph-sub reveal">{t.audition.sub}</div>
          </div>
        </div>
      </section>

      <OngoingAuditions list={ongoingAuditions} />

      <section className="aud" style={{ paddingTop: 40 }}>
        <div className="wrap">

          <AuditionBanners banners={banners} />

          <div className="aud-stats">
            <div className="aud-stat a reveal">
              <div className="as-k">{t.audition.appLabel}</div>
              <div className="as-v">
                {fmt(stats?.totalApplications)}
                {t.audition.appUnit && <small>{t.audition.appUnit}</small>}
              </div>
              <div className="as-d">{t.audition.appDesc}</div>
            </div>
            <div className="aud-stat b reveal">
              <div className="as-k">{t.audition.audLabel}</div>
              <div className="as-v">
                {fmt(stats?.totalAuditions)}
                {t.audition.audUnit && <small>{t.audition.audUnit}</small>}
              </div>
              <div className="as-d">{t.audition.audDesc}</div>
            </div>
          </div>
          {stats?.statDate && (
            <p className="aud-asof">
              {t.asOf.replace("{{date}}", stats.statDate.replaceAll("-", "."))}
            </p>
          )}

          <div className="aud-stories">
            <AuditionStories />
          </div>
        </div>
      </section>

      <Marquee blue />
      <DownloadBand />
      <Footer go={go} />
    </div>
  );
}

/* ---------------- TEAM SPACE ---------------- */
export function TeamSpacePage({ go }: { go?: (t: Tab) => void }) {
  const t = useT();
  const ref = useReveal();
  return (
    <div className="page" ref={ref}>
      <section className="ts">
        <div className="wrap">
          <div className="ph">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              className="z"
              src="/landing/zigg-icon.webp"
              alt="ZIGG"
              style={{ width: 56, margin: "0 auto 22px" }}
            />
            <Kinetic w1="TEAM SPACE" w2="ZIGG" />
            <div className="ph-sub reveal">{t.tsDemo.title}</div>
          </div>

          {/* 스페이스·장면 댓글·팀원 피드백·히스토리 데모 */}
          <div className="ts-block">
            <TeamSpaceDemo full />
          </div>

          {/* KEY FUNCTION */}
          <div className="ts-block">
            <div
              className="section-label reveal"
              style={{ display: "block", fontSize: 22, letterSpacing: ".06em" }}
            >
              {t.teamspace.keyFunction}
            </div>
            <div className="kf-grid">
              {t.teamspace.keyfuncs.map((k, i) => (
                <div className="kf-card reveal" key={i}>
                  <div className="kf-n">key function {i + 1}</div>
                  <div className="kf-pill">{k.pill}</div>
                  <div className="kf-shot">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={KEYFUNC_IMAGES[i]} alt={k.title} />
                  </div>
                  <h4>{k.title}</h4>
                  <p>{k.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <DownloadBand />
      <Footer go={go} />
    </div>
  );
}

/* ---------------- CHALLENGE teaser ---------------- */
export function ChallengeTeaser({
  banners,
}: {
  banners: ChallengeBannerDto[];
}) {
  const t = useT();
  const ref = useReveal();
  return (
    <section className="chl" id="challenge" ref={ref}>
      <div className="wrap">
        <div className="chl-inner reveal">
          <span className="soon-pill">◆ {t.teamspace.keyFunction}</span>
          <h2>
            ZIGG <span className="g">CHALLENGE</span>
          </h2>
          <p>{nl2br(t.challenge.desc)}</p>
          <div className="chl-row">
            {t.challenge.tags.map((tag, i) => (
              <span className="tag" key={i}>
                {tag}
              </span>
            ))}
          </div>
          <div className="chl-feat">
            {t.challenge.feats.map((f, i) => (
              <div key={i}>
                <b>{f.title}</b>
                <span>{f.desc}</span>
              </div>
            ))}
          </div>
        </div>
        {/* 챌린지 배너 — ZIGG 소식처럼 한 장씩 넘기는 캐러셀 */}
        {banners.length > 0 && <ChallengeCarousel banners={banners} />}
      </div>
    </section>
  );
}

/* ---------------- FOOTER ---------------- */
export function Footer({ go }: { go?: (t: Tab) => void }) {
  const t = useT();
  return (
    <footer className="ft">
      <div className="wrap ft-grid">
        <div>
          <div className="brand">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/landing/zigg-icon.webp" alt="" />
            <b>ZIGG</b>
          </div>
          <p className="ft-desc">{t.footer.desc}</p>
          <div className="ft-store">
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
        <div className="ft-cols">
          <div className="ft-col">
            <h5>Product</h5>
            <a href={go ? undefined : "/"} onClick={() => go?.("main")}>
              {t.nav.main}
            </a>
            <a href={go ? undefined : "/"} onClick={() => go?.("audition")}>
              Audition
            </a>
            <a href={go ? undefined : "/"} onClick={() => go?.("teamspace")}>
              Team Space
            </a>
            <a
              href={go ? undefined : "/"}
              onClick={() => {
                go?.("main");
                // 메인 렌더 후 챌린지 섹션으로 스크롤
                requestAnimationFrame(() =>
                  requestAnimationFrame(() =>
                    document
                      .getElementById("challenge")
                      ?.scrollIntoView({ behavior: "smooth", block: "start" })
                  )
                );
              }}
            >
              Challenge
            </a>
          </div>
          <div className="ft-col">
            <h5>Company</h5>
            <a>About</a>
            <a>Team ZIGG</a>
            <a>Partners</a>
            <a href={`mailto:${LINKS.contactEmail}`}>{LINKS.contactEmail}</a>
          </div>
          <div className="ft-col">
            <h5>Support</h5>
            {POLICY_LINKS.map((l) => (
              <a key={l.href} href={l.href}>
                {l.label}
              </a>
            ))}
          </div>
          <div className="ft-col">
            <h5>Follow</h5>
            <a href={LINKS.instagram} target="_blank" rel="noopener noreferrer">
              Instagram
            </a>
            <a href={LINKS.youtube} target="_blank" rel="noopener noreferrer">
              YouTube
            </a>
          </div>
        </div>
      </div>
      {/* 사업자 정보 — 전자상거래법 표시 의무 (언어와 무관하게 한국어 고정) */}
      <div className="wrap ft-biz">
        <p>
          <span>상호 {BUSINESS.companyName}</span>
          <span>대표자 {BUSINESS.ceo}</span>
          <span>사업자등록번호 {BUSINESS.bizNumber}</span>
          {BUSINESS.mailOrderNumber && (
            <span>통신판매업 신고번호 {BUSINESS.mailOrderNumber}</span>
          )}
        </p>
        <p>
          <span>주소 {BUSINESS.address}</span>
          <span>고객센터 {BUSINESS.phone}</span>
          <span>이메일 {BUSINESS.email}</span>
        </p>
      </div>
      <div className="wrap ft-base">
        <span>© 2025 ZIGG. All rights reserved.</span>
        <span className="ft-legal">
          {POLICY_LINKS.map((l) => (
            <a key={l.href} href={l.href} className={l.strong ? "strong" : ""}>
              {l.label}
            </a>
          ))}
        </span>
      </div>
    </footer>
  );
}
