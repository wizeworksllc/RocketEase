import { describe, expect, it } from "vitest";
import { storageOrigins } from "./origins";

describe("storageOrigins", () => {
  it("names the Azure account's blob host", () => {
    expect(storageOrigins({ STORAGE_DRIVER: "azure", AZURE_STORAGE_ACCOUNT: "rkeprod" })).toEqual(["https://rkeprod.blob.core.windows.net"]);
    expect(storageOrigins({ STORAGE_DRIVER: "azure" })).toEqual([]);
  });

  it("prefers the public endpoint, and adds the bucket host without path style", () => {
    expect(storageOrigins({ STORAGE_ENDPOINT: "http://minio:9000", STORAGE_PUBLIC_ENDPOINT: "http://localhost:5090/", STORAGE_FORCE_PATH_STYLE: "1", STORAGE_BUCKET: "media" })).toEqual(["http://localhost:5090"]);
    expect(storageOrigins({ STORAGE_ENDPOINT: "https://s3.us-east-1.amazonaws.com", STORAGE_BUCKET: "media" })).toEqual(["https://media.s3.us-east-1.amazonaws.com", "https://s3.us-east-1.amazonaws.com"]);
  });

  it("returns nothing for a missing or broken endpoint", () => {
    expect(storageOrigins({})).toEqual([]);
    expect(storageOrigins({ STORAGE_ENDPOINT: "not a url" })).toEqual([]);
  });
});
