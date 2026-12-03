"use client";

import { useState } from "react";
import { autoMusicOn, soundsOn, type Network, type NetworkSound } from "@rocketease/providers/client";
import { DEFAULT_MUSIC_VOLUME, DEFAULT_VIDEO_VOLUME, type LibraryMusic } from "@/lib/music/choice";
import { slideshowSeconds } from "@/lib/music/slides-timing";
import type { MusicTrack } from "@/lib/music/types";
import { NETWORK_LABEL, type ComposerChannel, type ComposerMusic } from "../types";
import type { ComposerState } from "../use-composer";
import { ChosenSound } from "./chosen-sound";
import { ChosenTrack } from "./chosen-track";
import { MusicOutcome } from "./music-outcome";
import { MusicPicker } from "./music-picker";
import { PhotoMusic } from "./photo-music";
import { useMusicDetail } from "./use-music-detail";
import { usePreview } from "./use-preview";

type Props = { s: ComposerState; workspaceId: string; config: ComposerMusic };

/** Create post's Music box (M15): one choice for the whole post — mixed in by us, or added by a network. */
export function MusicSection({ s, workspaceId, config }: Props) {
  const [picking, setPicking] = useState(false);
  const video = s.chosenAssets.find((a) => a.kind === "video") ?? null;
  const photoCount = s.chosenAssets.filter((a) => a.kind === "image").length;
  const photoOnly = !video && photoCount > 0;
  const library = s.music?.kind === "library" ? s.music : null;
  const preview = usePreview(workspaceId);
  const { detail, error, load } = useMusicDetail(workspaceId, library, video?.durationSeconds ?? null);
  const videoSeconds = video?.durationSeconds ?? (photoOnly ? slideshowSeconds(photoCount, detail?.track.bpm ?? null) : null);
  const soundChannel = photoOnly ? null : (s.selectedChannels.find((c) => soundsOn(c.network as Network, "reel")) ?? null);
  const autoChannel = s.selectedChannels.find((c) => autoMusicOn(c.network as Network)) ?? null;

  const pick = async (t: MusicTrack) => {
    const d = await load(t.id);
    if (!d) return;
    const keep = s.music && s.music.kind !== "network_auto" ? s.music : null;
    s.setMusic({ kind: "library", catalog: d.catalog, trackId: t.id, startMs: d.bestStartMs ?? 0, musicVolume: keep?.musicVolume ?? DEFAULT_MUSIC_VOLUME, videoVolume: keep?.videoVolume ?? DEFAULT_VIDEO_VOLUME });
    setPicking(false);
  };
  const pickSound = (snd: NetworkSound, ch: ComposerChannel) => {
    preview.stop();
    s.setMusic({ kind: "network_sound", network: ch.network, soundId: snd.id, title: snd.title, artist: snd.artist, durationMs: snd.durationMs, musicVolume: DEFAULT_MUSIC_VOLUME, videoVolume: DEFAULT_VIDEO_VOLUME });
    setPicking(false);
  };
  const remove = () => { preview.stop(); s.setMusic(null); };
  const chosenTrack = library && <ChosenTrack choice={library} track={detail?.track ?? null} waveform={detail?.waveform ?? null} videoSeconds={videoSeconds} preview={preview} onChange={(c: LibraryMusic) => s.setMusic(c)} onReplace={() => setPicking(true)} onRemove={remove} />;

  return (
    <div className="flex flex-col gap-4 border-t border-base-300 px-5 py-5">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">Music <span className="font-normal text-secondary">· optional</span></h3>
        {!s.music && !photoOnly && !config.unavailable && <button type="button" className="btn btn-outline btn-sm" onClick={() => setPicking(true)}>Add music</button>}
      </div>
      {config.unavailable && <p className="text-sm text-secondary">{config.unavailable}</p>}
      {!s.music && !photoOnly && !config.unavailable && <p className="text-sm text-secondary">Pick a song for your video. We mix it in, so it plays the same on every network.</p>}
      {photoOnly && !config.unavailable && (
        <PhotoMusic photoCount={photoCount} choice={s.music} track={detail?.track ?? null} autoNetwork={autoChannel?.network ?? null} autoLabel={NETWORK_LABEL[autoChannel?.network ?? ""] ?? "The network"} onChooseTrack={() => setPicking(true)} onChange={s.setMusic}>
          {chosenTrack ?? <button type="button" className="btn btn-outline btn-sm self-start" onClick={() => setPicking(true)}>Choose music</button>}
        </PhotoMusic>
      )}
      {!photoOnly && chosenTrack}
      {!photoOnly && s.music?.kind === "network_sound" && <ChosenSound choice={s.music} onChange={s.setMusic} onReplace={() => setPicking(true)} onRemove={remove} />}
      {!photoOnly && s.music?.kind === "network_auto" && (
        <div className="flex items-center justify-between gap-3 text-sm"><span>The network adds a song to photo posts only. This post has a video.</span><button type="button" className="btn btn-outline btn-sm" onClick={remove}>Remove</button></div>
      )}
      {s.music && <MusicOutcome s={s} choice={s.music} credits={config.creditsPerPost} />}
      {(error || preview.error) && <p role="alert" className="text-sm">{error ?? preview.error}</p>}
      {picking && <MusicPicker workspaceId={workspaceId} catalogLabel={config.catalogLabel} demo={config.demo} preview={preview} soundChannel={soundChannel} onPick={pick} onPickSound={pickSound} onClose={() => { preview.stop(); setPicking(false); }} />}
    </div>
  );
}
