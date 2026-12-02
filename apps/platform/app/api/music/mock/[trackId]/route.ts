import { catalogFor } from "@/lib/music";
import { MOCK_TRACKS, synthWav } from "@/lib/music/mock";

/** The mock catalogue's preview audio. Exists only where the mock catalogue is on. */
export async function GET(_req: Request, { params }: { params: Promise<{ trackId: string }> }) {
  if (!catalogFor("mock")) return new Response("Not found", { status: 404 });
  const { trackId } = await params;
  const track = MOCK_TRACKS.find((t) => t.id === trackId);
  if (!track) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(synthWav(track)), { headers: { "Content-Type": "audio/wav", "Cache-Control": "private, max-age=86400" } });
}
