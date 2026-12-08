import type { BetaFeature } from "./policy";

/** What an operator reads about each beta. Kept beside BETA_FEATURES so a new beta cannot ship unnamed. */
export const BETA_LABELS: Record<BetaFeature, { label: string; description: string }> = {
  "media.generation": { label: "Media generation", description: "Pictures, video and talking videos made with our vendor keys." },
  "music.library": { label: "Music library", description: "Licensed songs mixed into videos. Free Epidemic tier: test only." },
  "listening.threads_review": { label: "Threads search for Meta review", description: "Threads in Listening before Meta approves public search. Finds only the profile's own posts. For App Review only." },
};
