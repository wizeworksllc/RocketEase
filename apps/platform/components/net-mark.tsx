import { PlatformIcon, type Platform } from "@rocketease/ui/icons";

/** Network identity mark. The demo network's blue is a brand color, the one place hex is allowed. */
export function NetMark({ network, size = 16 }: { network: string; size?: number }) {
  if (network === "mock") return <span className="flex items-center justify-center rounded-full bg-[#1d4ed8] text-xs font-bold text-white" style={{ width: size, height: size }} aria-label="Demo network">D</span>;
  return <PlatformIcon platform={network as Platform} size={size} />;
}

/* Marks drawn on a full tile or disc (20 of 24 units): scaled 1.2× and cropped round, they fill the circle. */
const TILED = new Set(["instagram", "facebook", "linkedin", "tiktok", "x", "pinterest", "threads"]);

/** The mark filling a circle, for round channel pickers. Marks with no tile sit on a white disc. */
export function NetDot({ network, size = 32 }: { network: string; size?: number }) {
  if (network === "mock") return <NetMark network={network} size={size} />;
  const tiled = TILED.has(network);
  return (
    <span className={`flex items-center justify-center overflow-hidden rounded-full ${tiled ? "" : "border border-base-300 bg-base-100"}`} style={{ width: size, height: size }}>
      <span className="flex shrink-0"><NetMark network={network} size={Math.round(size * (tiled ? 1.2 : 0.6))} /></span>
    </span>
  );
}
