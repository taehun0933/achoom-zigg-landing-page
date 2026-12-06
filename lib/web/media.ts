/* 브라우저에서 지원서 사진·영상 준비 (앱과 같은 규격: 사진 1:1 JPEG, 영상 + 첫 장면 썸네일) */

export const MAX_IMAGES = 4;
export const MAX_VIDEOS = 2;
export const MAX_INTRO = 2000;
export const MAX_VIDEO_BYTES = 300 * 1024 * 1024;
export const VIDEO_EXTS = ["mp4", "mov", "webm", "mkv", "avi", "mpeg", "3gp", "wmv", "flv"];

const extOf = (name: string) => (name.split(".").pop() ?? "").toLowerCase();

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("이미지를 읽지 못했어요. JPG·PNG 파일을 올려 주세요."));
    img.src = src;
  });
}

function canvasToJpeg(canvas: HTMLCanvasElement, quality = 0.9): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("이미지 변환에 실패했어요."))),
      "image/jpeg",
      quality
    )
  );
}

/** 가운데 기준 1:1 크롭 + 긴 변 1080px 로 줄여 JPEG 로 */
export async function prepareImage(
  file: File
): Promise<{ blob: Blob; width: number; height: number; preview: string }> {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    const out = Math.min(side, 1080);
    const canvas = document.createElement("canvas");
    canvas.width = out;
    canvas.height = out;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("이미지 변환에 실패했어요.");
    ctx.drawImage(
      img,
      (img.naturalWidth - side) / 2,
      (img.naturalHeight - side) / 2,
      side,
      side,
      0,
      0,
      out,
      out
    );
    const blob = await canvasToJpeg(canvas);
    return { blob, width: out, height: out, preview: URL.createObjectURL(blob) };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** 영상 길이(초)와 첫 장면 썸네일(JPEG) */
export async function prepareVideo(file: File): Promise<{
  duration: number;
  extension: string;
  thumb: { blob: Blob; width: number; height: number; preview: string } | null;
}> {
  const extension = extOf(file.name) || "mp4";
  if (!VIDEO_EXTS.includes(extension)) {
    throw new Error("MP4·MOV 같은 영상 파일을 올려 주세요.");
  }
  if (file.size > MAX_VIDEO_BYTES) {
    throw new Error("영상은 300MB 이하로 올려 주세요.");
  }
  const url = URL.createObjectURL(file);
  const video = document.createElement("video");
  video.preload = "metadata";
  video.muted = true;
  video.playsInline = true;
  video.src = url;
  try {
    await new Promise<void>((resolve, reject) => {
      video.onloadedmetadata = () => resolve();
      video.onerror = () => reject(new Error("영상을 읽지 못했어요. 다른 파일로 시도해 주세요."));
    });
    const duration = video.duration;
    if (!Number.isFinite(duration) || duration <= 0) {
      throw new Error("영상 길이를 확인하지 못했어요.");
    }
    // 썸네일은 실패해도 영상 업로드는 진행
    let thumb = null;
    try {
      video.currentTime = Math.min(0.5, duration / 2);
      await new Promise<void>((resolve, reject) => {
        video.onseeked = () => resolve();
        setTimeout(() => reject(new Error("timeout")), 5000);
      });
      const w = video.videoWidth;
      const h = video.videoHeight;
      if (w > 0 && h > 0) {
        const scale = Math.min(1, 720 / Math.max(w, h));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(w * scale);
        canvas.height = Math.round(h * scale);
        canvas.getContext("2d")?.drawImage(video, 0, 0, canvas.width, canvas.height);
        const blob = await canvasToJpeg(canvas, 0.85);
        thumb = { blob, width: canvas.width, height: canvas.height, preview: URL.createObjectURL(blob) };
      }
    } catch {
      thumb = null;
    }
    return { duration, extension, thumb };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function newRequestKey(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}
