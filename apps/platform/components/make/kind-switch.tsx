/*
 * The one door's three kinds: Picture, Video, Person talking. Plain links, so
 * the choice is a page and works without JavaScript. A kind this deployment
 * or this organization can't make is absent, not locked.
 */
import Link from "next/link";
import { workspacePath } from "@/lib/nav";

export type MakeKind = "picture" | "video" | "talking";

const KINDS: { key: MakeKind; label: string; hint: string; path: string; icon: React.ReactNode }[] = [
  {
    key: "picture", label: "Picture", hint: "A post image in your brand's look", path: "create/make?kind=picture",
    icon: <><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="9" cy="10" r="2" /><path d="M21 16l-5-5-9 9" /></>,
  },
  {
    key: "video", label: "Video", hint: "A short clip from your photos, with music", path: "create/make?kind=video",
    icon: <><rect x="3" y="5" width="13" height="14" rx="2" /><path d="M16 10l5-3v10l-5-3" /></>,
  },
  {
    key: "talking", label: "Person talking", hint: "A presenter says your script to camera", path: "create/make/talking",
    icon: <><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></>,
  },
];

export function KindSwitch({ workspaceId, current, available }: { workspaceId: string; current: MakeKind; available: MakeKind[] }) {
  const kinds = KINDS.filter((k) => available.includes(k.key));
  if (kinds.length < 2) return null;
  return (
    <nav aria-label="What to make" className="grid gap-3 sm:grid-cols-3">
      {kinds.map((k) => {
        const on = k.key === current;
        return (
          <Link
            key={k.key}
            href={workspacePath(workspaceId, k.path)}
            aria-current={on ? "page" : undefined}
            className={`flex items-center gap-3 rounded-box border p-4 ${on ? "border-2 border-neutral" : "border-base-300 hover:border-base-content/40"}`}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">{k.icon}</svg>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="font-semibold">{k.label}</span>
              <span className="text-sm text-secondary">{k.hint}</span>
            </span>
            {on && <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" role="img" aria-label="Selected"><path d="M5 12l5 5 9-10" /></svg>}
          </Link>
        );
      })}
    </nav>
  );
}
