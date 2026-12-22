import { describe, expect, it } from "vitest";
import { photoPathBelongsToBusiness } from "@/lib/photo-access";

describe("public photo file authorization", () => {
  it("allows the business's file, including rotated files", () => {
    expect(photoPathBelongsToBusiness("owner/business/photo.webp", "business")).toBe(true);
    expect(photoPathBelongsToBusiness("owner/business/revoked/photo.webp", "business")).toBe(true);
  });
  it("rejects another business's private file", () => {
    expect(photoPathBelongsToBusiness("owner/other/photo.webp", "business")).toBe(false);
  });
  it("rejects path traversal and missing folders", () => {
    expect(photoPathBelongsToBusiness("owner/business/../other/photo.webp", "business")).toBe(false);
    expect(photoPathBelongsToBusiness("business/photo.webp", "business")).toBe(false);
  });
});