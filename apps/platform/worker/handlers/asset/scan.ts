/*
 * Malware scanning through clamd's INSTREAM command (deploy/k8s/base/clamav.yaml).
 * CLAMAV_HOST unset means no scanner: the asset passes with NOT_SCANNED_NOTE, or
 * fails closed when REQUIRE_ASSET_SCAN=1. A scanner that does not answer is "error".
 */
import { Socket } from "node:net";
import { NOT_SCANNED_NOTE } from "@/lib/assets/scan-note";

export type ScanResult = { status: "clean" | "infected" | "error"; note?: string };

const CHUNK = 1024 * 1024;
const TIMEOUT_MS = 5 * 60_000;

/** clamd answers "stream: OK", "stream: <signature> FOUND" or "<reason> ERROR". */
export function parseClamdReply(reply: string): ScanResult {
  const text = reply.replace(/\0/g, "").trim();
  if (/^stream: OK$/.test(text)) return { status: "clean" };
  const found = /^stream: (.+) FOUND$/.exec(text);
  if (found) return { status: "infected", note: found[1] };
  return { status: "error", note: `scanner: ${text || "no answer"}` };
}

/** "clamav:3310" → host and port; the port defaults to clamd's 3310. */
export function clamdAddress(value: string): { host: string; port: number } {
  const [host, port] = value.split(":");
  return { host, port: port ? Number(port) : 3310 };
}

function frame(buf: Buffer): Buffer[] {
  const parts: Buffer[] = [Buffer.from("zINSTREAM\0")];
  for (let i = 0; i < buf.length; i += CHUNK) {
    const chunk = buf.subarray(i, i + CHUNK);
    const len = Buffer.alloc(4);
    len.writeUInt32BE(chunk.length);
    parts.push(len, chunk);
  }
  parts.push(Buffer.alloc(4));
  return parts;
}

export function scanWithClamd(buf: Buffer, address: string): Promise<ScanResult> {
  const { host, port } = clamdAddress(address);
  return new Promise((resolve) => {
    const socket = new Socket();
    let reply = "";
    const done = (r: ScanResult) => { socket.destroy(); resolve(r); };
    socket.setTimeout(TIMEOUT_MS, () => done({ status: "error", note: "scanner did not answer in time" }));
    socket.on("error", (e) => done({ status: "error", note: `scanner unreachable: ${e.message}` }));
    socket.on("data", (d) => { reply += d.toString("utf8"); if (reply.includes("\0")) done(parseClamdReply(reply)); });
    socket.on("end", () => done(parseClamdReply(reply)));
    socket.connect(port, host, () => { for (const p of frame(buf)) socket.write(p); });
  });
}

export async function scanBuffer(buf: Buffer): Promise<ScanResult> {
  const address = process.env.CLAMAV_HOST;
  if (!address) {
    if (process.env.REQUIRE_ASSET_SCAN === "1") return { status: "error", note: "a scan is required here, and no scanner is configured" };
    return { status: "clean", note: NOT_SCANNED_NOTE };
  }
  return scanWithClamd(buf, address);
}
