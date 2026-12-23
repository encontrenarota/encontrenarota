import { beforeEach, describe, expect, it, vi } from "vitest";
import { Blob } from "node:buffer";

const mocks = vi.hoisted(() => ({
  getUser: vi.fn(), from: vi.fn(), rpc: vi.fn(), download: vi.fn(), remove: vi.fn(),
}));
vi.mock("@supabase/supabase-js", () => ({ createClient: () => ({
  auth: { getUser: mocks.getUser }, from: mocks.from, rpc: mocks.rpc,
}) }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: {
  storage: { from: () => ({ download: mocks.download, remove: mocks.remove }) },
} }));
import { handlePrivatePhoto } from "@/lib/private-photos.server";

const request = () => new Request("https://example.test/api/photos/photo", { headers: { Authorization: "Bearer test-session" } });
let owner: string;
beforeEach(() => {
  vi.clearAllMocks();
  owner = "owner";
  mocks.getUser.mockResolvedValue({ data: { user: { id: "owner" } }, error: null });
  mocks.rpc.mockResolvedValue({ data: false, error: null });
  mocks.download.mockResolvedValue({ data: new Blob(["image"], { type: "image/webp" }), error: null });
  mocks.remove.mockResolvedValue({ error: null });
  mocks.from.mockImplementation((table: string) => {
    let deletion = false;
    const query = {
      select: () => deletion ? Promise.resolve({ data: [{ id: "photo" }], error: null }) : query,
      eq: () => query,
      delete: () => { deletion = true; return query; },
      maybeSingle: () => Promise.resolve({ error: null, data: table === "business_photos"
        ? { id: "photo", business_id: "business", storage_path: "uploader/business/image.webp" }
        : { owner_id: owner } }),
    };
    return query;
  });
});

describe("private photos verify current access on every request", () => {
  it("requires a verified session", async () => {
    const response = await handlePrivatePhoto(new Request("https://example.test"), "photo", "GET");
    expect(response.status).toBe(401);
    expect(mocks.download).not.toHaveBeenCalled();
  });
  it("rejects invalid sessions", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: null }, error: new Error("invalid") });
    expect((await handlePrivatePhoto(request(), "photo", "GET")).status).toBe(401);
    expect(mocks.download).not.toHaveBeenCalled();
  });
  it("lets the current owner read image bytes without a reusable storage link", async () => {
    const response = await handlePrivatePhoto(request(), "photo", "GET");
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    expect(response.headers.get("Location")).toBeNull();
    expect(await response.text()).toBe("image");
  });
  it("immediately rejects the old owner after a transfer, even with the same session and photo identifier", async () => {
    expect((await handlePrivatePhoto(request(), "photo", "GET")).status).toBe(200);
    mocks.download.mockClear();
    owner = "new-owner";
    expect((await handlePrivatePhoto(request(), "photo", "GET")).status).toBe(404);
    expect(mocks.download).not.toHaveBeenCalled();
  });
  it("does not allow the old owner to delete a transferred photo", async () => {
    owner = "new-owner";
    expect((await handlePrivatePhoto(request(), "photo", "DELETE")).status).toBe(404);
    expect(mocks.remove).not.toHaveBeenCalled();
  });
  it("preserves verified administrator access", async () => {
    owner = "another-owner";
    mocks.rpc.mockResolvedValue({ data: true, error: null });
    expect((await handlePrivatePhoto(request(), "photo", "GET")).status).toBe(200);
    expect(mocks.rpc).toHaveBeenCalledWith("has_role", { _user_id: "owner", _role: "admin" });
  });
  it("lets a current owner remove its photo and file", async () => {
    expect((await handlePrivatePhoto(request(), "photo", "DELETE")).status).toBe(204);
    expect(mocks.remove).toHaveBeenCalledWith(["uploader/business/image.webp"]);
  });
});