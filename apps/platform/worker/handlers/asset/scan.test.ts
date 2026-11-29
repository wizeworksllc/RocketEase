import { createServer, type Server } from "node:net";
import { afterEach, describe, expect, it } from "vitest";
import { clamdAddress, parseClamdReply, scanBuffer, scanWithClamd } from "./scan";

describe("parseClamdReply", () => {
  it("reads clean, infected and error answers", () => {
    expect(parseClamdReply("stream: OK\0")).toEqual({ status: "clean" });
    expect(parseClamdReply("stream: Win.Test.EICAR_HDB-1 FOUND\0")).toEqual({ status: "infected", note: "Win.Test.EICAR_HDB-1" });
    expect(parseClamdReply("INSTREAM size limit exceeded. ERROR\0").status).toBe("error");
    expect(parseClamdReply("")).toEqual({ status: "error", note: "scanner: no answer" });
  });

  it("defaults the port to 3310", () => {
    expect(clamdAddress("clamav")).toEqual({ host: "clamav", port: 3310 });
    expect(clamdAddress("clamav:3311")).toEqual({ host: "clamav", port: 3311 });
  });
});

/** A fake clamd: collects the INSTREAM frames, then answers. */
function fakeClamd(answer: (body: Buffer) => string): Promise<{ server: Server; port: number }> {
  return new Promise((resolve) => {
    const server = createServer((s) => {
      let data = Buffer.alloc(0);
      s.on("data", (d) => {
        data = Buffer.concat([data, d]);
        if (data.length >= 14 && data.subarray(-4).equals(Buffer.alloc(4))) {
          const body = data.subarray(10 + 4, data.length - 4);
          s.end(answer(body) + "\0");
        }
      });
    });
    server.listen(0, "127.0.0.1", () => resolve({ server, port: (server.address() as { port: number }).port }));
  });
}

let open: Server | null = null;
afterEach(() => { open?.close(); open = null; delete process.env.CLAMAV_HOST; delete process.env.REQUIRE_ASSET_SCAN; });

describe("scanWithClamd", () => {
  it("streams the bytes with the INSTREAM framing and reads the verdict", async () => {
    const { server, port } = await fakeClamd((body) => (body.toString() === "hello" ? "stream: OK" : "stream: Bad FOUND"));
    open = server;
    expect(await scanWithClamd(Buffer.from("hello"), `127.0.0.1:${port}`)).toEqual({ status: "clean" });
    expect(await scanWithClamd(Buffer.from("other"), `127.0.0.1:${port}`)).toEqual({ status: "infected", note: "Bad" });
  });

  it("an unreachable scanner is an error, never clean", async () => {
    const r = await scanWithClamd(Buffer.from("x"), "127.0.0.1:1");
    expect(r.status).toBe("error");
  });
});

describe("scanBuffer without a scanner", () => {
  it("passes with a note, or fails closed when a scan is required", async () => {
    expect((await scanBuffer(Buffer.from("x"))).status).toBe("clean");
    process.env.REQUIRE_ASSET_SCAN = "1";
    expect((await scanBuffer(Buffer.from("x"))).status).toBe("error");
  });
});
