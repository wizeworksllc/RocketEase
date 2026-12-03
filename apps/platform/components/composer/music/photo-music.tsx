"use client";

import { useState } from "react";
import { slideshowSeconds, secondsPerPhoto } from "@/lib/music/slides-timing";
import type { MusicChoice } from "@/lib/music/choice";
import type { MusicTrack } from "@/lib/music/types";
import { NetMark } from "../../library-screen";
import { formatSeconds } from "./photo-timing";

type Mode = "video" | "photos" | null;
type Props = {
  photoCount: number;
  choice: MusicChoice | null;
  track: MusicTrack | null;
  /** A selected TikTok account (or the demo network) that can add its own song. */
  autoNetwork: string | null;
  autoLabel: string;
  onChooseTrack: () => void;
  onChange: (c: MusicChoice | null) => void;
  children: React.ReactNode;
};

/** A photo post: make it a short video with our music, or keep the photos and let TikTok add a song (mockup Photos). */
export function PhotoMusic({ photoCount, choice, track, autoNetwork, autoLabel, onChooseTrack, onChange, children }: Props) {
  const [mode, setMode] = useState<Mode>(choice?.kind === "library" ? "video" : choice?.kind === "network_auto" ? "photos" : null);
  const each = secondsPerPhoto(track?.bpm ?? null);
  const total = slideshowSeconds(photoCount, track?.bpm ?? null);
  const pickVideo = () => { setMode("video"); if (choice?.kind !== "library") { onChange(null); onChooseTrack(); } };
  const pickPhotos = () => { setMode("photos"); onChange(autoNetwork ? { kind: "network_auto" } : null); };
  const box = (on: boolean) => `flex flex-col gap-3 rounded-box border p-4 ${on ? "border-2 border-base-content" : "border-base-300"}`;

  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="sr-only">Music for a photo post</legend>
      <p className="text-sm">Music plays on videos. This post is photos, so pick one:</p>
      <div className={box(mode === "video")}>
        <label className="flex cursor-pointer items-start gap-3">
          <input type="radio" name="photo-music" checked={mode === "video"} onChange={pickVideo} className="mt-1 accent-base-content" />
          <span>
            <span className="block text-sm font-semibold">Make it a short video with music</span>
            <span className="block text-xs text-secondary">{photoCount} {photoCount === 1 ? "photo" : "photos"}, {formatSeconds(each)} each, {formatSeconds(total)} in all. Plays on every network that takes video.</span>
          </span>
        </label>
        {mode === "video" && <div className="flex flex-col gap-3 pl-7">{children}</div>}
        {mode === "video" && choice?.kind === "library" && <p className="pl-7 text-xs">Photos change on the beat. Each photo fits inside the frame, with nothing cut off.</p>}
      </div>
      <div className={box(mode === "photos")}>
        <label className="flex cursor-pointer items-start gap-3">
          <input type="radio" name="photo-music" checked={mode === "photos"} onChange={pickPhotos} className="mt-1 accent-base-content" />
          <span>
            <span className="block text-sm font-semibold">Keep it as photos</span>
            <span className="block text-xs text-secondary">Most networks post photos with no music.</span>
          </span>
        </label>
        {mode === "photos" && autoNetwork && (
            <label className="ml-7 flex cursor-pointer items-start gap-3 rounded-field bg-base-200 p-3">
              <NetMark network={autoNetwork} size={20} />
              <span className="flex-1">
                <span className="block text-sm font-semibold">Let {autoLabel} add a song</span>
                <span className="block text-xs text-secondary">{autoLabel} picks the song. You can change it later in the {autoLabel} app.</span>
              </span>
              <input type="checkbox" checked={choice?.kind === "network_auto"} onChange={(e) => onChange(e.target.checked ? { kind: "network_auto" } : null)} aria-label={`Let ${autoLabel} add a song`} className="h-4.5 w-4.5 accent-base-content" />
            </label>
          )}
      </div>
    </fieldset>
  );
}
