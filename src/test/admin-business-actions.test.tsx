import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, cleanup } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AdminBusinessActions } from "@/components/AdminBusinessActions";

const mocks = vi.hoisted(() => ({ from: vi.fn(), update: vi.fn(), remove: vi.fn(), eq: vi.fn(), select: vi.fn(), single: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: mocks.from } }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
const business = { id: "business-123", name: "Negócio de teste", status: "publicado" };

function mount() {
  render(<QueryClientProvider client={new QueryClient()}><AdminBusinessActions business={business} /></QueryClientProvider>);
}

beforeEach(() => {
  vi.clearAllMocks();
  const chain = { update: mocks.update, delete: mocks.remove, eq: mocks.eq, select: mocks.select, single: mocks.single };
  mocks.from.mockReturnValue(chain);
  mocks.update.mockReturnValue(chain);
  mocks.remove.mockReturnValue(chain);
  mocks.eq.mockReturnValue(chain);
  mocks.select.mockReturnValue(chain);
  mocks.single.mockResolvedValue({ data: { id: business.id }, error: null });
});
afterEach(cleanup);

describe("Admin business actions", () => {
  it("unpublishes only the selected business without deleting it", async () => {
    mount();
    fireEvent.click(screen.getByRole("button", { name: "Despublicar" }));
    await waitFor(() => expect(mocks.single).toHaveBeenCalled());
    expect(mocks.from).toHaveBeenCalledWith("businesses");
    expect(mocks.update).toHaveBeenCalledWith({ status: "em_analise", rejection_reason: null });
    expect(mocks.eq).toHaveBeenCalledWith("id", "business-123");
    expect(mocks.remove).not.toHaveBeenCalled();
  });
  it("deletes only the selected business after explicit confirmation", async () => {
    mount();
    fireEvent.click(screen.getByRole("button", { name: "Excluir", exact: true }));
    expect(mocks.remove).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(mocks.remove).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Excluir", exact: true }));
    fireEvent.click(screen.getByRole("button", { name: "Excluir definitivamente" }));
    await waitFor(() => expect(mocks.single).toHaveBeenCalled());
    expect(mocks.from).toHaveBeenCalledWith("businesses");
    expect(mocks.remove).toHaveBeenCalledTimes(1);
    expect(mocks.eq).toHaveBeenCalledWith("id", "business-123");
    expect(mocks.update).not.toHaveBeenCalled();
  });
});