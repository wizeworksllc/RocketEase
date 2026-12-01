/* Data the Picture and Video screens receive. */
import type { JobView, MadeFile } from "@/lib/make/job";
import type { LibraryPick } from "../talking/types";

export type QuickData = {
  workspaceId: string;
  kind: "picture" | "video";
  brandBrief: string;
  library: LibraryPick[];
  /** A clip being made, or made, when the URL names one. */
  job: JobView;
  /** Pictures just made, when the URL names them. */
  made: MadeFile[];
  /** "about 2 credits", or null when no rate is configured. */
  costs: { picture: string | null; clip5: string | null; clip10: string | null };
};
