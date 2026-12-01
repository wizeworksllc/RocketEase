"use client";

/*
 * The layered preview (M12.6 WP2). Live layers over the real placement
 * geometry: base media, safe-zone guide, the renderer's own resolved
 * overlays, caption cues, and an approximated audio mix. The frame says
 * plainly that the accepted render is authoritative — the browser
 * approximates type metrics and the mix, and hides neither.
 */
import { useCallback, useMemo, useRef, useState } from "react";
import { resolveRenderSpec } from "@/lib/media/compose/spec";
import { BASE_VARIANT_ID, DEFAULT_AUDIO, DEFAULT_CAPTIONS } from "@/lib/media/plan/types";
import { expandVariants } from "@/lib/media/plan/variants";
import { PreviewCaption } from "./preview-caption";
import { PreviewOverlays } from "./preview-overlays";
import { AcceptSection, PlacementTabs, TakeStepper } from "./preview-parts";
import { usePreviewAudio } from "./use-preview-audio";
import type { PlanEditorState } from "./use-plan-editor";
import type { EditorAsset, EditorData } from "./types";

const FIT = { width: 420, height: 620 };

type MediaProps = { base: EditorAsset | null; shotId?: string; attach: (el: HTMLVideoElement | null) => void; onTime: (ms: number) => void; onEnded: (el: HTMLVideoElement) => void };

function ShotMedia({ base, shotId, attach, onTime, onEnded }: MediaProps) {
  if (!base?.url) return null;
  if (base.kind === "image") {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={base.url} alt="" className="absolute inset-0 h-full w-full object-cover" />;
  }
  if (base.kind !== "video") return null;
  return (
    <video
      key={shotId}
      ref={attach}
      src={base.url}
      controls
      playsInline
      className="absolute inset-0 h-full w-full object-cover"
      onTimeUpdate={(e) => onTime(Math.round(e.currentTarget.currentTime * 1000))}
      onEnded={(e) => onEnded(e.currentTarget)}
    />
  );
}

/** The base variant's spec for the chosen placement — what the renderer will draw. */
function usePreviewSpec(state: PlanEditorState, data: EditorData) {
  const variant = useMemo(() => {
    const all = expandVariants(state.plan);
    return all.find((v) => v.id === BASE_VARIANT_ID) ?? all[0];
  }, [state.plan]);
  const spec = useMemo(
    () => (variant ? resolveRenderSpec({ variant, placement: state.placement, kit: data.kit }) : null),
    [variant, state.placement, data.kit],
  );
  return { shots: variant?.shots ?? [], spec };
}

/**
 * Multi-take plans play SEQUENTIALLY (the plan's own order) — the browser's
 * stand-in for the concat assembly that runs at accept.
 */
function useTakePlayback(count: number) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  // State-backed as well: a ref mutation alone never re-runs the audio
  // effect, and the mix must be attached BEFORE the first play, not after.
  const [videoEl, setVideoEl] = useState<HTMLVideoElement | null>(null);
  const attach = useCallback((el: HTMLVideoElement | null) => {
    videoRef.current = el;
    setVideoEl(el);
  }, []);
  const [timeMs, setTimeMs] = useState(0);
  const [shotIndex, setShotIndex] = useState(0);
  const onEnded = (el: HTMLVideoElement) => {
    if (shotIndex >= count - 1) return el.pause();
    setShotIndex(shotIndex + 1);
    setTimeMs(0);
    requestAnimationFrame(() => videoRef.current?.play().catch(() => {}));
  };
  return { videoEl, attach, timeMs, setTimeMs, index: Math.min(shotIndex, count - 1), setShotIndex, onEnded };
}

export function PlanPreview({ state, data }: { state: PlanEditorState; data: EditorData }) {
  const { shots, spec } = usePreviewSpec(state, data);
  const play = useTakePlayback(shots.length);
  const audio = { ...DEFAULT_AUDIO, ...state.plan.audio };
  const captions = { ...DEFAULT_CAPTIONS, ...state.plan.captions };
  const asset = (id?: string) => (id ? (data.assets[id]?.url ?? null) : null);
  usePreviewAudio({ video: play.videoEl, voiceUrl: asset(audio.voiceoverAssetId), musicUrl: asset(audio.musicAssetId), musicGainDb: audio.musicGainDb, duckDb: audio.duckDb });

  if (!spec) return null;
  const scale = Math.min(FIT.width / spec.canvas.width, FIT.height / spec.canvas.height);
  const frame = { width: Math.round(spec.canvas.width * scale), height: Math.round(spec.canvas.height * scale) };
  const { index, timeMs } = play;
  const shot = shots[index];
  // Cue timing runs across the WHOLE piece: previous takes' planned seconds
  // plus the current take's clock — the voice does not restart per take.
  const offsetMs = shots.slice(0, index).reduce((sum, s) => sum + (s.durationSeconds ?? 0) * 1000, 0);
  const cue = captions.burnIn ? data.cues.find((c) => offsetMs + timeMs >= c.startMs && offsetMs + timeMs < c.endMs) : undefined;

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <PlacementTabs state={state} data={data} />
      <div className="relative overflow-hidden rounded-box border border-base-300" style={{ width: frame.width, height: frame.height, backgroundColor: spec.backgroundHex }}>
        <ShotMedia base={shot?.assetId ? (data.assets[shot.assetId] ?? null) : null} shotId={shot?.id} attach={play.attach} onTime={play.setTimeMs} onEnded={play.onEnded} />
        {/* Safe zone — the region platform chrome leaves alone. */}
        <div
          aria-hidden
          className="pointer-events-none absolute border border-dashed border-info/60"
          style={{ left: spec.safe.x * scale, top: spec.safe.y * scale, width: spec.safe.width * scale, height: spec.safe.height * scale }}
        />
        <PreviewOverlays spec={spec} scale={scale} logoUrls={data.logoUrls} />
        {cue && <PreviewCaption text={cue.text} look={captions.look} spec={spec} scale={scale} />}
      </div>
      {shots.length > 1 && <TakeStepper index={index} count={shots.length} onStep={play.setShotIndex} />}
      <AcceptSection state={state} data={data} />
    </div>
  );
}
