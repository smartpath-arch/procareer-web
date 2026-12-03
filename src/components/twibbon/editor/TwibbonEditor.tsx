"use client";

// Ported from smartpath-web TwibbonEditor (same interaction model: drag, wheel,
// pinch, +/- zoom, Fit/Fill, reset, canvas export at the frame's resolution),
// with ProCareer branding and a few fixes:
//  - only JPG/JPEG/PNG accepted, with a visible error for other files
//  - zoom buttons step 5% (SmartPath: 1%) and never reach 0%
//  - preview box uses the frame's real aspect ratio, so preview == export
//  - errors while loading the frame or exporting are shown instead of failing silently
//  - the exported file is handed to the parent for the Instagram share step

import React, { useCallback, useEffect, useRef, useState } from "react";

type Props = {
  frameSrc: string;
  outputFileName?: string;
  onExported?: (file: File) => void;
};

type Transform = { x: number; y: number; scale: number };
type FitMode = "fit" | "fill";

const ACCEPTED_TYPES = ["image/jpeg", "image/png"];
const ACCEPTED_EXT = /\.(jpe?g|png)$/i;
const MAX_FILE_BYTES = 15 * 1024 * 1024;
const MIN_SCALE = 0.05;
const MAX_SCALE = 3;
const BUTTON_STEP = 0.05;
const WHEEL_STEP = 0.01;
const DRAG_THRESHOLD = 4;

const DEFAULT_HINT =
  "Kalau posisi fotomu sudah pas, tinggal download twibbonnya ya! 💜✨";

type Hint = { tone: "info" | "success" | "error"; text: string };

export default function TwibbonEditor({
  frameSrc,
  outputFileName = "twibbon-procareer.png",
  onExported,
}: Props) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [photoImg, setPhotoImg] = useState<HTMLImageElement | null>(null);
  const [frameImg, setFrameImg] = useState<HTMLImageElement | null>(null);
  const [frameError, setFrameError] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [fitMode, setFitMode] = useState<FitMode>("fill");
  const [t, setT] = useState<Transform>({ x: 0, y: 0, scale: 1 });
  const initialRef = useRef<Transform>({ x: 0, y: 0, scale: 1 });
  const pointers = useRef<Map<number, { x: number; y: number }>>(new Map());
  const lastPinchDist = useRef<number | null>(null);
  const didDragRef = useRef(false);
  const downRef = useRef<{ x: number; y: number } | null>(null);
  const [hint, setHint] = useState<Hint>({ tone: "info", text: DEFAULT_HINT });

  const resetHint = () => setHint({ tone: "info", text: DEFAULT_HINT });

  // Frame is loaded with CORS so the canvas can be exported afterwards.
  useEffect(() => {
    setFrameImg(null);
    setFrameError(false);
    if (!frameSrc) {
      setFrameError(true);
      return;
    }
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => setFrameImg(img);
    img.onerror = () => setFrameError(true);
    img.src = frameSrc;
  }, [frameSrc]);

  // Release the object URL of the previous photo.
  useEffect(() => {
    return () => {
      if (photoUrl) URL.revokeObjectURL(photoUrl);
    };
  }, [photoUrl]);

  const frameW = frameImg?.naturalWidth || 1080;
  const frameH = frameImg?.naturalHeight || 1350;

  const openPicker = () => inputRef.current?.click();

  const computeAutoTransform = useCallback(
    (img: HTMLImageElement, mode: FitMode): Transform | null => {
      if (!containerRef.current) return null;
      const rect = containerRef.current.getBoundingClientRect();
      const iw = img.naturalWidth;
      const ih = img.naturalHeight;
      if (!iw || !ih || !rect.width || !rect.height) return null;
      const scaleFit = Math.min(rect.width / iw, rect.height / ih);
      const scaleFill = Math.max(rect.width / iw, rect.height / ih);
      return { x: 0, y: 0, scale: mode === "fit" ? scaleFit : scaleFill };
    },
    [],
  );

  const applyAuto = (img: HTMLImageElement | null, mode: FitMode) => {
    if (!img) return;
    const next = computeAutoTransform(img, mode);
    if (!next) return;
    setT(next);
    initialRef.current = next;
  };

  const onPickFile: React.ChangeEventHandler<HTMLInputElement> = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const typeOk =
      ACCEPTED_TYPES.includes(file.type) || ACCEPTED_EXT.test(file.name);
    if (!typeOk) {
      setHint({
        tone: "error",
        text: "Format foto tidak didukung. Gunakan JPG, JPEG, atau PNG ya.",
      });
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setHint({ tone: "error", text: "Ukuran foto maksimal 15MB ya." });
      return;
    }

    setProcessing(true);
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      setPhotoUrl(url);
      setPhotoImg(img);
      setFitMode("fill");
      requestAnimationFrame(() => applyAuto(img, "fill"));
      setProcessing(false);
      resetHint();
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setProcessing(false);
      setHint({
        tone: "error",
        text: "Foto tidak bisa dibaca. Coba pilih foto lain (JPG/PNG).",
      });
    };
    img.src = url;
  };

  const changeImage = () => {
    setPhotoUrl(null);
    setPhotoImg(null);
    const init = { x: 0, y: 0, scale: 1 };
    initialRef.current = init;
    setT(init);
    resetHint();
    openPicker();
  };

  const reset = () => {
    setT(initialRef.current);
    resetHint();
  };

  const zoomBy = (delta: number) => {
    setT((prev) => ({
      ...prev,
      scale: clamp(prev.scale + delta, MIN_SCALE, MAX_SCALE),
    }));
  };

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const handler = (e: WheelEvent) => {
      if (!photoImg) return;
      e.preventDefault();
      zoomBy(e.deltaY < 0 ? WHEEL_STEP : -WHEEL_STEP);
    };
    el.addEventListener("wheel", handler, { passive: false });
    return () => el.removeEventListener("wheel", handler);
  }, [photoImg]);

  const onPointerDown: React.PointerEventHandler<HTMLDivElement> = (e) => {
    const el = e.target as HTMLElement;
    if (el.closest("button, a, input, textarea, select")) return;
    (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    didDragRef.current = false;
    downRef.current = { x: e.clientX, y: e.clientY };
  };

  const onPointerMove: React.PointerEventHandler<HTMLDivElement> = (e) => {
    if (!pointers.current.has(e.pointerId)) return;
    if (downRef.current) {
      const dx0 = e.clientX - downRef.current.x;
      const dy0 = e.clientY - downRef.current.y;
      if (Math.hypot(dx0, dy0) > DRAG_THRESHOLD) didDragRef.current = true;
    }
    const prevPoint = pointers.current.get(e.pointerId)!;
    const nextPoint = { x: e.clientX, y: e.clientY };
    pointers.current.set(e.pointerId, nextPoint);

    const pts = Array.from(pointers.current.values());
    if (pts.length === 1) {
      const dx = nextPoint.x - prevPoint.x;
      const dy = nextPoint.y - prevPoint.y;
      setT((p) => ({ ...p, x: p.x + dx, y: p.y + dy }));
      return;
    }
    if (pts.length === 2) {
      const dist = distance(pts[0], pts[1]);
      if (lastPinchDist.current == null) {
        lastPinchDist.current = dist;
        return;
      }
      // Proportional zoom: spreading the fingers 10% wider zooms in 10%,
      // at any zoom level (a fixed step felt too slow when zoomed in).
      const ratio =
        lastPinchDist.current > 0 ? dist / lastPinchDist.current : 1;
      lastPinchDist.current = dist;
      setT((p) => ({
        ...p,
        scale: clamp(p.scale * ratio, MIN_SCALE, MAX_SCALE),
      }));
    }
  };

  const onPointerUp: React.PointerEventHandler<HTMLDivElement> = (e) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) lastPinchDist.current = null;
    downRef.current = null;
    setTimeout(() => {
      didDragRef.current = false;
    }, 0);
  };

  /** Draw photo + frame at the frame's native size, exactly like the preview. */
  const renderBlob = (): Promise<Blob> =>
    new Promise((resolve, reject) => {
      if (!photoImg || !frameImg || !containerRef.current) {
        reject(new Error("not-ready"));
        return;
      }
      const W = frameW;
      const H = frameH;
      const canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("no-canvas"));
        return;
      }
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, W, H);

      const rect = containerRef.current.getBoundingClientRect();
      const scaleX = W / rect.width;
      const scaleY = H / rect.height;
      const imgW = photoImg.naturalWidth * t.scale;
      const imgH = photoImg.naturalHeight * t.scale;
      const dx = (rect.width / 2 - imgW / 2 + t.x) * scaleX;
      const dy = (rect.height / 2 - imgH / 2 + t.y) * scaleY;

      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(photoImg, dx, dy, imgW * scaleX, imgH * scaleY);
      ctx.drawImage(frameImg, 0, 0, W, H);

      try {
        canvas.toBlob(
          (blob) => (blob ? resolve(blob) : reject(new Error("empty-blob"))),
          "image/png",
        );
      } catch (err) {
        // SecurityError when the frame host does not send CORS headers.
        reject(err);
      }
    });

  const downloadTwibbon = async () => {
    setExporting(true);
    try {
      const blob = await renderBlob();
      const file = new File([blob], outputFileName, { type: "image/png" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = outputFileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      onExported?.(file);
      setHint({ tone: "success", text: "Twibbon berhasil didownload ✅" });
    } catch (err) {
      console.error("[twibbon] export failed", err);
      setHint({
        tone: "error",
        text: "Gagal membuat twibbon. Muat ulang halaman lalu coba lagi.",
      });
    } finally {
      setExporting(false);
    }
  };

  const hintClass =
    hint.tone === "error"
      ? "bg-rose-50 text-rose-700"
      : hint.tone === "success"
        ? "bg-emerald-50 text-emerald-700"
        : "bg-amber-50 text-amber-900";

  return (
    <div className="rounded-2xl border bg-slate-50 p-4 md:p-5">
      <p className="text-sm font-semibold text-slate-800 mb-3">
        Choose your photo:
      </p>
      <div
        ref={containerRef}
        className="relative mx-auto w-full max-w-sm overflow-hidden rounded-2xl bg-white border"
        style={{ aspectRatio: `${frameW} / ${frameH}`, touchAction: "none" }}
        onClick={() => {
          if (didDragRef.current || photoImg || processing) return;
          openPicker();
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        role={photoImg ? undefined : "button"}
        aria-label={photoImg ? undefined : "Pilih foto"}
      >
        {!photoUrl && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center text-slate-500 text-center w-full cursor-pointer">
            {processing ? (
              <p className="text-sm font-semibold">Memproses foto...</p>
            ) : (
              <>
                <p className="text-sm font-semibold">
                  Klik disini untuk memilih foto
                </p>
                <p className="text-xs mt-1">Upload foto (JPG/JPEG/PNG).</p>
              </>
            )}
          </div>
        )}

        {photoUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={photoUrl}
            alt="Foto kamu"
            className="absolute left-1/2 top-1/2 z-0 select-none"
            draggable={false}
            style={{
              transform: `translate(-50%, -50%) translate(${t.x}px, ${t.y}px) scale(${t.scale})`,
              transformOrigin: "center",
              willChange: "transform",
              userSelect: "none",
              pointerEvents: "none",
              maxWidth: "none",
              maxHeight: "none",
            }}
          />
        )}

        {frameError ? (
          <div className="absolute inset-x-0 bottom-0 z-10 bg-rose-50 px-3 py-2 text-center text-xs text-rose-700">
            Frame twibbon gagal dimuat. Muat ulang halaman ya.
          </div>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={frameSrc}
            crossOrigin="anonymous"
            alt="Frame twibbon"
            className="absolute inset-0 z-10 h-full w-full pointer-events-none select-none"
            draggable={false}
          />
        )}

        {photoImg && (
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              reset();
            }}
            className="absolute bottom-3 right-3 z-20 h-7 rounded-full bg-white/95 border border-slate-200 shadow-md px-2.5 flex items-center gap-1 text-xs font-semibold text-slate-700 active:scale-95"
            aria-label="Reset posisi"
            title="Reset posisi"
          >
            <svg
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M21 12a9 9 0 1 1-2.64-6.36"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <path
                d="M21 4v6h-6"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            Reset
          </button>
        )}
        {photoImg && (
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              const nextMode: FitMode = fitMode === "fill" ? "fit" : "fill";
              setFitMode(nextMode);
              applyAuto(photoImg, nextMode);
            }}
            className="absolute bottom-3 left-3 z-20 rounded-full bg-white/95 border border-slate-200 shadow-md px-3 py-1 text-xs font-semibold text-slate-700 active:scale-95"
            title={
              fitMode === "fill"
                ? "Tampilkan semua (Fit)"
                : "Penuhi frame (Fill)"
            }
          >
            {fitMode === "fill" ? "Fit" : "Fill"}
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept=".jpg,.jpeg,.png,image/jpeg,image/png"
        onChange={onPickFile}
        className="hidden"
      />

      <div className="mt-4 flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => zoomBy(-BUTTON_STEP)}
          disabled={!photoImg}
          className="h-10 w-10 rounded-full border border-slate-300 bg-white text-slate-900 text-xl font-bold flex items-center justify-center shadow-sm active:scale-95 disabled:opacity-50"
          aria-label="Zoom out"
        >
          −
        </button>
        <div className="text-sm text-slate-700 min-w-[88px] text-center">
          Zoom {Math.round(t.scale * 100)}%
        </div>
        <button
          type="button"
          onClick={() => zoomBy(BUTTON_STEP)}
          disabled={!photoImg}
          className="h-10 w-10 rounded-full border border-slate-300 bg-white text-slate-900 text-xl font-bold flex items-center justify-center shadow-sm active:scale-95 disabled:opacity-50"
          aria-label="Zoom in"
        >
          +
        </button>
      </div>

      <div className="mt-3 flex flex-col items-center gap-3">
        <button
          type="button"
          onClick={changeImage}
          className="rounded-full border bg-rose-50 px-4 py-2 text-sm sm:px-6 sm:py-2 sm:text-base text-rose-700 font-semibold disabled:opacity-50"
          disabled={!photoImg}
        >
          Ganti foto
        </button>

        <button
          type="button"
          onClick={downloadTwibbon}
          className="w-full max-w-[280px] sm:max-w-sm rounded-full bg-[#431f70] hover:bg-[#24123a] px-4 py-2.5 text-sm sm:px-6 sm:py-3 sm:text-base text-white font-bold disabled:opacity-50"
          disabled={!photoImg || !frameImg || exporting}
        >
          {exporting ? "Menyiapkan..." : "Download Twibbon"}
        </button>

        <div
          className={`w-full max-w-sm rounded-xl px-4 py-2 text-center text-sm ${hintClass}`}
          role="status"
          aria-live="polite"
        >
          {hint.text}
        </div>
      </div>
    </div>
  );
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

function distance(a: { x: number; y: number }, b: { x: number; y: number }) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}
