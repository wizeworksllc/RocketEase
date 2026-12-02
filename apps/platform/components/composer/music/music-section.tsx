"use client";

import { useState } from "react";
import { DEFAULT_MUSIC_VOLUME, DEFAULT_VIDEO_VOLUME } from "@/lib/music/choice";
import type { MusicTrack } from "@/lib/music/types";
import { NetMark } from "../../library-screen";
import type { ComposerMusic } from "../types";
import type { ComposerState } from "../use-composer";
import { ChosenTrack } from "./chosen-track";
import { MusicPicker } from "./music-picker";
import { useMusicDetail } from "./use-music-detail";
import { usePreview } from "./use-preview";

type Props = { s: ComposerState; workspaceId: string; config: ComposerMusic };

/** Create post's Music box (M15): one choice for the whole post, mixed into its video before it goes out. */
export function MusicSection({ s, workspaceId, config }: Props) {
  const [picking, setPicking] = useState(false);
  const video = s.chosenAssets.find((a) => a.kind === "video") ?? null;
  const videoSeconds = video?.durationSeconds ?? null;
  const preview = usePreview(workspaceId);
  const { detail, error, load } = useMusicDetail(workspaceId, s.music, videoSeconds);

  const pick = async (t: MusicTrack) => {
    const d = await load(t.id);
    if (!d) return;
    s.setMusic({ kind: "library", catalog: d.catalog, trackId: t.id, startMs: d.bestStartMs ?? 0, musicVolume: s.music?.musicVolume ?? DEFAULT_MUSIC_VOLUME, videoVolume: s.music?.videoVolume ?? DEFAULT_VIDEO_VOLUME });
    setPicking(false);
  };
  const remove = () => { preview.stop(); s.setMusic(null); };

  return (
    <div className="flex flex-col gap-4 border-t border-base-300 px-5 py-5">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">Music <span className="font-normal text-secondary">· optional</span></h3>
        {!s.music && !config.unavailable && <button type="button" className="btn btn-outline btn-sm" onClick={() => setPicking(true)}>Add music</button>}
      </div>
      {config.unavailable && <p className="text-sm text-secondary">{config.unavailable}</p>}
      {!s.music && !config.unavailable && <p className="text-sm text-secondary">Pick a song for your video. We mix it in, so it plays the same on every network.</p>}
      {s.music && (
        <>
          <ChosenTrack choice={s.music} track={detail?.track ?? null} waveform={detail?.waveform ?? null} videoSeconds={videoSeconds} preview={preview} onChange={s.setMusic} onReplace={() => setPicking(true)} onRemove={remove} />
          <Outcome s={s} hasVideo={Boolean(video)} credits={config.creditsPerPost} />
        </>
      )}
      {(error || preview.error) && <p role="alert" className="text-sm">{error ?? preview.error}</p>}
      {picking && <MusicPicker workspaceId={workspaceId} catalogLabel={config.catalogLabel} demo={config.demo} preview={preview} onPick={pick} onClose={() => { preview.stop(); setPicking(false); }} />}
    </div>
  );
}

/** What happens on each selected network, and what it costs — said before anyone schedules. */
function Outcome({ s, hasVideo, credits }: { s: ComposerState; hasVideo: boolean; credits: number | null }) {
  return (
    <div className="flex flex-col gap-2 rounded-field bg-base-200 p-3 text-xs">
      {!hasVideo && <p className="font-medium">Music plays on videos. Add a video, or this post goes out without music.</p>}
      <ul className="flex flex-wrap gap-x-4 gap-y-1.5">
        {s.selectedChannels.map((c) => (
          <li key={c.id} className="flex items-center gap-1.5">
            <NetMark network={c.network} size={14} />{c.name}: {hasVideo ? "plays in the video" : "no music"}
          </li>
        ))}
      </ul>
      <p className="text-secondary">{credits === null ? "Music price isn't set yet." : `Uses ${credits} credits once, when the music is mixed in. Moving the post to a new time doesn't charge again.`}</p>
    </div>
  );
}
