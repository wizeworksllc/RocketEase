"use client";

/*
 * The "new version" card (images/update-prompt.png). It never reloads on its own:
 * only Refresh does. Later hides it for an hour.
 */
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { Button } from "@wizeworks/silicaui-react";
import { RELEASE, isStaleBuildError, liveRelease, markUpdate, updateStore } from "@/lib/release";

const CHECK_EVERY_MS = 5 * 60_000;
const LATER_MS = 60 * 60_000;
/** Signed-in surfaces only; public pages (link in bio, legal) never show it. */
const APP_PATHS = /^\/(app|agency|staff|onboarding)(\/|$)/;

const COPY = {
  new: { title: "A new version of RocketEase is ready", body: "Refresh to get it. Save anything you are working on first." },
  failed: { title: "RocketEase was updated", body: "Your last action did not run. Nothing was saved, sent or published. Refresh, then try again." },
};

async function checkRelease() {
  try {
    const res = await fetch("/api/version", { cache: "no-store" });
    const live = res.ok ? liveRelease(await res.json()) : null;
    if (live && live !== RELEASE) markUpdate("new");
  } catch {
    // Offline or mid-rollout: the next check tries again.
  }
}

/** Poll, re-check when the tab comes back, and catch a chunk that no longer exists. */
function useReleaseWatch(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const onError = (e: ErrorEvent | PromiseRejectionEvent) => {
      if (isStaleBuildError("reason" in e ? e.reason : e.error)) markUpdate("new");
    };
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onError);
    if (!RELEASE) return () => { window.removeEventListener("error", onError); window.removeEventListener("unhandledrejection", onError); };
    const onVisible = () => document.visibilityState === "visible" && checkRelease();
    const timer = window.setInterval(checkRelease, CHECK_EVERY_MS);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onError);
    };
  }, [active]);
}

/** Lift the toast stack above the card so neither covers the other (globals.css reads --update-offset). */
function useToastOffset(ref: React.RefObject<HTMLDivElement | null>, shown: boolean) {
  useLayoutEffect(() => {
    const root = document.documentElement;
    const el = ref.current;
    if (!shown || !el) {
      root.style.removeProperty("--update-offset");
      return;
    }
    const set = () => root.style.setProperty("--update-offset", `${el.offsetHeight + 8}px`);
    set();
    const ro = new ResizeObserver(set);
    ro.observe(el);
    return () => { ro.disconnect(); root.style.removeProperty("--update-offset"); };
  }, [ref, shown]);
}

export function UpdatePrompt() {
  const active = APP_PATHS.test(usePathname() ?? "");
  const signal = useSyncExternalStore(updateStore.subscribe, updateStore.get, updateStore.getServer);
  const [hiddenUntil, setHiddenUntil] = useState(0);
  const [, rerender] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  useReleaseWatch(active);

  // A new failed action outranks Later: the user just clicked and nothing happened.
  useEffect(() => { if (signal?.kind === "failed") setHiddenUntil(0); }, [signal]);
  // Re-show after Later: one timer for the hour, not a ticking clock.
  useEffect(() => {
    if (!hiddenUntil) return;
    const t = window.setTimeout(() => rerender((n) => n + 1), Math.max(0, hiddenUntil - Date.now()));
    return () => window.clearTimeout(t);
  }, [hiddenUntil]);

  const shown = active && signal !== null && Date.now() >= hiddenUntil;
  useToastOffset(ref, shown);
  if (!shown) return null;

  const copy = COPY[signal.kind];
  return (
    <div ref={ref} role="status" className="fixed inset-x-2.5 bottom-22 z-70 rounded-box border border-base-300 bg-base-100 p-4 shadow-md md:inset-x-auto md:right-4 md:bottom-4 md:w-88">
      <div className="flex items-start gap-2.5">
        <span aria-hidden className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-base-200">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12a9 9 0 1 1-3-6.7L21 8" /><path d="M21 3v5h-5" /></svg>
        </span>
        <div>
          <p className="text-sm font-semibold leading-snug">{copy.title}</p>
          <p className="mt-0.5 text-hint text-base-content/80">{copy.body}</p>
          <div className="mt-3 flex gap-2">
            <Button size="sm" color="primary" onClick={() => window.location.reload()}>Refresh</Button>
            <Button size="sm" variant="outline" color="neutral" onClick={() => setHiddenUntil(Date.now() + LATER_MS)}>Later</Button>
          </div>
        </div>
      </div>
    </div>
  );
}
