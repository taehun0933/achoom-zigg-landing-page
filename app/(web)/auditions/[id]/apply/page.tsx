"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ApiError,
  createApplication,
  fetchFeedbackOptions,
  fetchIsApplied,
  fetchOngoingAuditions,
  fetchRemainTickets,
  uploadImage,
  uploadVideo,
  type ApplicationRequest,
  type AuditionDto,
  type FeedbackOption,
  type FeedbackType,
} from "@/lib/web/api";
import { useAuth } from "@/lib/web/auth";
import { COUNTRIES } from "@/lib/web/countries";
import { ddayLabel, fmtDate } from "@/lib/web/format";
import {
  MAX_IMAGES,
  MAX_INTRO,
  MAX_VIDEOS,
  newRequestKey,
  prepareImage,
  prepareVideo,
} from "@/lib/web/media";

type Media = {
  key: string;
  preview: string | null;
  status: "uploading" | "done" | "error";
  id?: number;
  error?: string;
};

const POSITIONS = [
  { value: "Vocal", label: "보컬" },
  { value: "Dance", label: "댄스" },
  { value: "Rap", label: "랩" },
];
const GENDERS = [
  { value: "Male", label: "남성" },
  { value: "Female", label: "여성" },
];

const PLAN_TEXT: Record<FeedbackType, { title: string; desc: string }> = {
  NONE: { title: "피드백 없이 지원", desc: "지원서만 제출해요." },
  BASIC: {
    title: "일반 피드백",
    desc: "영상 전반에 대한 피드백으로 나의 강점과 보완점을 살펴보세요.",
  },
  ADVANCED: {
    title: "고급 피드백",
    desc: "항목별 점수와 영상의 특정 시점에 연결된 코멘트까지 받아보세요.",
  },
};

type Load =
  | { state: "loading" }
  | { state: "notFound" }
  | { state: "applied"; audition: AuditionDto }
  | { state: "ready"; audition: AuditionDto }
  | { state: "error"; message: string };

export default function ApplyPage() {
  const params = useParams<{ id: string }>();
  const auditionId = Number(params?.id);
  const router = useRouter();
  const { ready, token, me } = useAuth();

  const [load, setLoad] = useState<Load>({ state: "loading" });
  const [options, setOptions] = useState<FeedbackOption[]>([]);
  const [silver, setSilver] = useState<number | null>(null);

  // 비회원 → 로그인·회원가입 후 이 화면으로 돌아온다
  useEffect(() => {
    if (ready && !token) {
      router.replace(`/login?next=${encodeURIComponent(`/auditions/${auditionId}/apply`)}`);
    }
  }, [ready, token, auditionId, router]);

  useEffect(() => {
    if (!ready || !token || !Number.isFinite(auditionId)) return;
    let alive = true;
    (async () => {
      try {
        const [list, applied, opts, remain] = await Promise.all([
          fetchOngoingAuditions(),
          fetchIsApplied(auditionId),
          fetchFeedbackOptions(auditionId).catch(() => [] as FeedbackOption[]),
          fetchRemainTickets().catch(() => null),
        ]);
        if (!alive) return;
        const audition = list.find((a) => a.id === auditionId);
        setOptions(opts);
        setSilver(remain ? remain.silverTicketAmount : 0);
        if (!audition) setLoad({ state: "notFound" });
        else setLoad({ state: applied ? "applied" : "ready", audition });
      } catch (e) {
        if (alive) setLoad({ state: "error", message: e instanceof Error ? e.message : "불러오지 못했어요." });
      }
    })();
    return () => {
      alive = false;
    };
  }, [ready, token, auditionId]);

  if (!ready || !token || load.state === "loading") {
    return <div className="w-card w-state">불러오는 중이에요…</div>;
  }
  if (load.state === "notFound") {
    return (
      <div className="w-card w-state">
        <p>지금 접수 중인 오디션이 아니에요.</p>
        <a className="w-btn primary" href="/auditions">접수 중인 오디션 보기</a>
      </div>
    );
  }
  if (load.state === "error") {
    return <div className="w-card w-state">{load.message}</div>;
  }
  if (load.state === "applied") {
    return (
      <div className="w-card w-state">
        <p>
          <b>{load.audition.title}</b>에 이미 지원했어요.
        </p>
        <a className="w-btn primary" href="/my">내 페이지에서 확인하기</a>
      </div>
    );
  }
  return (
    <ApplyForm
      audition={load.audition}
      options={options}
      silver={silver ?? 0}
      defaultName={me?.name ?? ""}
      defaultNation={me?.nationality ?? "KR"}
      onSubmitted={() => setLoad({ state: "applied", audition: load.audition })}
    />
  );
}

function ApplyForm({
  audition,
  options,
  silver,
  defaultName,
  defaultNation,
  onSubmitted,
}: {
  audition: AuditionDto;
  options: FeedbackOption[];
  silver: number;
  defaultName: string;
  defaultNation: string;
  onSubmitted: () => void;
}) {
  const [name, setName] = useState(defaultName);
  const [birthYear, setBirthYear] = useState("");
  const [height, setHeight] = useState("");
  const [weight, setWeight] = useState("");
  const [gender, setGender] = useState("");
  const [nation, setNation] = useState(defaultNation || "KR");
  const [position, setPosition] = useState("");
  const [instagram, setInstagram] = useState("");
  const [contact, setContact] = useState("");
  const [intro, setIntro] = useState("");
  const [images, setImages] = useState<Media[]>([]);
  const [videos, setVideos] = useState<Media[]>([]);
  const [plan, setPlan] = useState<FeedbackType>("NONE");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  // 결과가 불확실한 제출은 같은 키로 재시도 (티켓 중복 차감 방지)
  const requestKey = useRef<string>(newRequestKey());
  const imageInput = useRef<HTMLInputElement>(null);
  const videoInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (defaultName && !name) setName(defaultName);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [defaultName]);

  const planCost = useMemo(() => {
    const cost: Record<FeedbackType, number> = { NONE: 0, BASIC: 1, ADVANCED: 2 };
    options.forEach((o) => (cost[o.feedbackType] = o.ticketAmount));
    return cost;
  }, [options]);
  const planEnabled = (t: FeedbackType) =>
    t === "NONE" || (options.find((o) => o.feedbackType === t)?.enabled ?? t === "BASIC");

  const need = planCost[plan];
  const shortage = need > silver;

  const addImages = useCallback(async (files: FileList | null) => {
    if (!files) return;
    const room = MAX_IMAGES - images.length;
    for (const file of Array.from(files).slice(0, room)) {
      const key = `${Date.now()}-${Math.random()}`;
      setImages((p) => [...p, { key, preview: null, status: "uploading" }]);
      try {
        const img = await prepareImage(file);
        setImages((p) => p.map((m) => (m.key === key ? { ...m, preview: img.preview } : m)));
        const id = await uploadImage(img.blob, img.width, img.height);
        setImages((p) => p.map((m) => (m.key === key ? { ...m, status: "done", id } : m)));
      } catch (e) {
        const msg = e instanceof Error ? e.message : "업로드 실패";
        setImages((p) => p.map((m) => (m.key === key ? { ...m, status: "error", error: msg } : m)));
      }
    }
  }, [images.length]);

  const addVideos = useCallback(async (files: FileList | null) => {
    if (!files) return;
    const room = MAX_VIDEOS - videos.length;
    for (const file of Array.from(files).slice(0, room)) {
      const key = `${Date.now()}-${Math.random()}`;
      setVideos((p) => [...p, { key, preview: null, status: "uploading" }]);
      try {
        const v = await prepareVideo(file);
        setVideos((p) => p.map((m) => (m.key === key ? { ...m, preview: v.thumb?.preview ?? null } : m)));
        let thumbId: number | undefined;
        if (v.thumb) {
          thumbId = await uploadImage(v.thumb.blob, v.thumb.width, v.thumb.height).catch(() => undefined);
        }
        const id = await uploadVideo(file, v.duration, v.extension, thumbId);
        setVideos((p) => p.map((m) => (m.key === key ? { ...m, status: "done", id } : m)));
      } catch (e) {
        const msg = e instanceof Error ? e.message : "업로드 실패";
        setVideos((p) => p.map((m) => (m.key === key ? { ...m, status: "error", error: msg } : m)));
      }
    }
  }, [videos.length]);

  const uploading = images.some((m) => m.status === "uploading") || videos.some((m) => m.status === "uploading");
  const doneImages = images.filter((m) => m.status === "done");
  const doneVideos = videos.filter((m) => m.status === "done");

  const missing: string[] = [];
  if (!name.trim()) missing.push("이름");
  if (!/^\d{4}$/.test(birthYear.trim())) missing.push("출생연도(4자리)");
  if (!height.trim()) missing.push("키");
  if (!weight.trim()) missing.push("몸무게");
  if (!gender) missing.push("성별");
  if (!position) missing.push("지원 분야");
  if (!contact.trim()) missing.push("연락처");
  if (doneImages.length === 0) missing.push("사진 1장 이상");
  if (doneVideos.length === 0) missing.push("영상 1개 이상");

  const canSubmit = missing.length === 0 && !uploading && !busy && !shortage;

  const submit = async () => {
    if (!canSubmit) return;
    setBusy(true);
    setError(null);
    const body: ApplicationRequest = {
      name: name.trim(),
      ageOrYear: birthYear.trim(),
      height: `${height.trim().replace(/cm$/i, "")}cm`,
      weight: `${weight.trim().replace(/kg$/i, "")}kg`,
      gender,
      nation,
      desiredPosition: position,
      introduction: intro,
      images: doneImages.map((m) => m.id!),
      videos: doneVideos.map((m) => m.id!),
      instagramId: instagram.trim(),
      contactInfo: contact.trim(),
      acceptFeedback: plan !== "NONE",
      feedbackType: plan,
      requestKey: requestKey.current,
    };
    try {
      await createApplication(audition.id, body);
      setDone(true);
    } catch (e) {
      const status = e instanceof ApiError ? e.status : 0;
      if (status === 0 || status >= 500 || status === 408 || status === 429) {
        // 처리 여부를 알 수 없음 → 같은 키로 다시 시도하게 둔다
        setError("제출 결과를 확인하지 못했어요. 같은 내용으로 다시 제출해 주세요 (중복 차감되지 않아요).");
      } else {
        requestKey.current = newRequestKey();
        setError(e instanceof Error ? e.message : "지원에 실패했어요.");
      }
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <div className="w-card w-state">
        <h2 className="w-title sm">지원이 완료됐어요 🎉</h2>
        <p>
          <b>{audition.title}</b> 지원서를 제출했어요.
          {plan !== "NONE" && " 피드백이 공개되면 내 페이지에서 확인할 수 있어요."}
        </p>
        <div className="w-row">
          <a className="w-btn primary" href="/my">내 페이지</a>
          <button className="w-btn ghost" onClick={onSubmitted}>확인</button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-apply">
      <div className="w-card w-apply-aud">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={audition.thumbnail?.imageKey} alt="" />
        <div>
          <div className="w-aud-company">{audition.company}</div>
          <h1 className="w-title sm">{audition.title}</h1>
          <div className="w-aud-meta">
            <span className="w-pill">{ddayLabel(audition.endDate, audition.isAlwaysOn)}</span>
            {audition.isAlwaysOn ? "상시 접수" : `${fmtDate(audition.startDate)} ~ ${fmtDate(audition.endDate)}`}
          </div>
          {audition.qualification && <p className="w-aud-qual">{audition.qualification}</p>}
        </div>
      </div>

      <section className="w-card">
        <h2 className="w-sec">기본 정보</h2>
        <div className="w-grid2">
          <label className="w-field"><span>이름 *</span>
            <input value={name} maxLength={50} onChange={(e) => setName(e.target.value)} />
          </label>
          <label className="w-field"><span>출생연도 *</span>
            <input value={birthYear} inputMode="numeric" maxLength={4} placeholder="예) 2005"
              onChange={(e) => setBirthYear(e.target.value.replace(/\D/g, ""))} />
          </label>
          <label className="w-field"><span>키 (cm) *</span>
            <input value={height} inputMode="decimal" maxLength={5} placeholder="예) 168"
              onChange={(e) => setHeight(e.target.value.replace(/[^\d.]/g, ""))} />
          </label>
          <label className="w-field"><span>몸무게 (kg) *</span>
            <input value={weight} inputMode="decimal" maxLength={5} placeholder="예) 52"
              onChange={(e) => setWeight(e.target.value.replace(/[^\d.]/g, ""))} />
          </label>
          <div className="w-field"><span>성별 *</span>
            <div className="w-seg">
              {GENDERS.map((g) => (
                <button key={g.value} type="button" className={gender === g.value ? "on" : ""}
                  onClick={() => setGender(g.value)}>{g.label}</button>
              ))}
            </div>
          </div>
          <label className="w-field"><span>국적 *</span>
            <select value={nation} onChange={(e) => setNation(e.target.value)}>
              {COUNTRIES.map((c) => (
                <option key={c.code} value={c.code}>{c.flag} {c.nameKo}</option>
              ))}
            </select>
          </label>
          <div className="w-field"><span>지원 분야 *</span>
            <div className="w-seg">
              {POSITIONS.map((p) => (
                <button key={p.value} type="button" className={position === p.value ? "on" : ""}
                  onClick={() => setPosition(p.value)}>{p.label}</button>
              ))}
            </div>
          </div>
          <label className="w-field"><span>인스타그램</span>
            <input value={instagram} maxLength={50} placeholder="@ 없이 아이디만" onChange={(e) => setInstagram(e.target.value)} />
          </label>
          <label className="w-field full"><span>연락처 *</span>
            <input value={contact} maxLength={50} placeholder="전화번호 또는 이메일" onChange={(e) => setContact(e.target.value)} />
          </label>
        </div>
      </section>

      <section className="w-card">
        <h2 className="w-sec">자기소개</h2>
        <textarea className="w-textarea" value={intro} maxLength={MAX_INTRO} rows={6}
          placeholder="나를 소개해 주세요." onChange={(e) => setIntro(e.target.value)} />
        <div className="w-count">{intro.length} / {MAX_INTRO}</div>
      </section>

      <section className="w-card">
        <h2 className="w-sec">사진 <small>{images.length} / {MAX_IMAGES} · 1:1 로 맞춰 올라가요</small></h2>
        <div className="w-media-grid">
          {images.map((m) => (
            <MediaTile key={m.key} m={m} onRemove={() => setImages((p) => p.filter((x) => x.key !== m.key))} />
          ))}
          {images.length < MAX_IMAGES && (
            <button type="button" className="w-media-add" onClick={() => imageInput.current?.click()}>+ 사진 추가</button>
          )}
        </div>
        <input ref={imageInput} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden
          onChange={(e) => { void addImages(e.target.files); e.target.value = ""; }} />
      </section>

      <section className="w-card">
        <h2 className="w-sec">영상 <small>{videos.length} / {MAX_VIDEOS} · 300MB 이하</small></h2>
        <div className="w-media-grid">
          {videos.map((m) => (
            <MediaTile key={m.key} m={m} video onRemove={() => setVideos((p) => p.filter((x) => x.key !== m.key))} />
          ))}
          {videos.length < MAX_VIDEOS && (
            <button type="button" className="w-media-add" onClick={() => videoInput.current?.click()}>+ 영상 추가</button>
          )}
        </div>
        <input ref={videoInput} type="file" accept="video/*" multiple hidden
          onChange={(e) => { void addVideos(e.target.files); e.target.value = ""; }} />
      </section>

      <section className="w-card">
        <h2 className="w-sec">피드백 신청</h2>
        <p className="w-sub">나에게 필요한 피드백을 선택해 보세요. 피드백 1회에 실버 티켓이 차감돼요.</p>
        <div className="w-plans">
          {(["NONE", "BASIC", "ADVANCED"] as FeedbackType[]).map((t) => {
            const enabled = planEnabled(t);
            return (
              <button key={t} type="button" disabled={!enabled}
                className={"w-plan" + (plan === t ? " on" : "")} onClick={() => setPlan(t)}>
                <b>{PLAN_TEXT[t].title}</b>
                <span>{enabled ? PLAN_TEXT[t].desc : "이 오디션에서는 신청할 수 없어요."}</span>
                <em>{t === "NONE" ? "무료" : `실버 티켓 ${planCost[t]}장`}</em>
              </button>
            );
          })}
        </div>
        <div className={"w-ticket-line" + (shortage ? " short" : "")}>
          <span>보유 실버 티켓 <b>{silver}장</b>{need > 0 && <> · 필요 <b>{need}장</b></>}</span>
          {shortage ? (
            <a className="w-btn primary sm" href={`/tickets?next=${encodeURIComponent(`/auditions/${audition.id}/apply`)}`}>
              티켓 안내 (앱에서 구매)
            </a>
          ) : (
            <a className="w-link" href="/tickets">티켓 안내</a>
          )}
        </div>
      </section>

      <div className="w-submit">
        <p className={"w-msg" + (error ? " err" : "")} title={error ?? ""}>
          {error ?? (uploading ? "파일을 올리는 중이에요…" : missing.length ? `입력 필요: ${missing.join(", ")}` : shortage ? "티켓이 부족해요." : " ")}
        </p>
        <button className="w-btn primary block lg" disabled={!canSubmit} onClick={submit}>
          {busy ? "제출하는 중…" : need > 0 ? `티켓 ${need}장 사용하고 지원하기` : "지원하기"}
        </button>
      </div>
    </div>
  );
}

function MediaTile({ m, video, onRemove }: { m: Media; video?: boolean; onRemove: () => void }) {
  return (
    <div className={"w-media" + (m.status === "error" ? " err" : "")} title={m.error ?? ""}>
      {m.preview ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={m.preview} alt="" />
      ) : (
        <div className="w-media-ph">{video ? "영상" : "사진"}</div>
      )}
      {m.status === "uploading" && <div className="w-media-state">올리는 중…</div>}
      {m.status === "error" && <div className="w-media-state">{m.error ?? "실패"}</div>}
      {video && m.status === "done" && <div className="w-media-badge">▶</div>}
      <button type="button" className="w-media-x" onClick={onRemove} aria-label="삭제">×</button>
    </div>
  );
}
