import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, render, waitFor } from "@testing-library/react";

type Listener = (event: string, session: unknown) => void;
let emit: Listener = vi.fn();
const getSession = vi.fn();
const joinElysia = vi.fn();

vi.mock("@shared/services/UserService", () => ({
  UserService: { getSession, joinElysia },
}));
vi.mock("@shared/services/SupabaseWithAbort", () => ({
  supabaseWithAbort: {
    request: vi.fn(async (_key: string, fn: (client: unknown) => unknown) =>
      fn({
        auth: {
          onAuthStateChange: (listener: Listener) => {
            emit = listener;
            return { data: { subscription: { unsubscribe: vi.fn() } } };
          },
        },
      }),
    ),
  },
}));

const { AuthProvider } = await import("./AuthContext");

describe("AuthProvider", () => {
  beforeEach(() => {
    getSession.mockReset().mockResolvedValue(null);
    joinElysia.mockReset().mockResolvedValue(null);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("joins Elysia once when someone signs in, not again for a refreshed session", async () => {
    render(<AuthProvider>app</AuthProvider>);
    await waitFor(() => expect(getSession).toHaveBeenCalled());
    expect(joinElysia).not.toHaveBeenCalled();

    act(() => emit("SIGNED_IN", { user: { id: "u1" } }));
    act(() => emit("TOKEN_REFRESHED", { user: { id: "u1" } }));
    expect(joinElysia).toHaveBeenCalledTimes(1);
  });

  it("joins Elysia when someone is already signed in at launch", async () => {
    getSession.mockResolvedValue({ user: { id: "u1" } });
    render(<AuthProvider>app</AuthProvider>);
    await waitFor(() => expect(joinElysia).toHaveBeenCalledTimes(1));
  });

  it("tries again after joining fails, but not once signed out", async () => {
    vi.useFakeTimers();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    joinElysia.mockRejectedValue(new Error("offline"));
    render(<AuthProvider>app</AuthProvider>);
    await act(() => vi.advanceTimersByTimeAsync(0));

    await act(async () => emit("SIGNED_IN", { user: { id: "u1" } }));
    expect(joinElysia).toHaveBeenCalledTimes(1);
    await act(() => vi.advanceTimersByTimeAsync(60_000));
    expect(joinElysia).toHaveBeenCalledTimes(2);

    await act(async () => emit("SIGNED_OUT", null));
    await act(() => vi.advanceTimersByTimeAsync(120_000));
    expect(joinElysia).toHaveBeenCalledTimes(2);
  });
});
