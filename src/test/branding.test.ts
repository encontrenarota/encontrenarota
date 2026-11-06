import { describe, expect, it } from "vitest";
import { logoFileError } from "@/lib/branding";

describe("logo uploads", () => {
  it("accepts PNG with transparency support", () => expect(logoFileError({ type: "image/png", size: 1024 })).toBeNull());
  it("rejects executable SVG content", () => expect(logoFileError({ type: "image/svg+xml", size: 1024 })).not.toBeNull());
  it("enforces the bucket's 5 MB limit", () => {
    expect(logoFileError({ type: "image/png", size: 5 * 1024 * 1024 })).toBeNull();
    expect(logoFileError({ type: "image/png", size: 5 * 1024 * 1024 + 1 })).not.toBeNull();
  });
});