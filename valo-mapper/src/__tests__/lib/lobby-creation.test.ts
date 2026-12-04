import {
  clearPendingLobbyToast,
  PENDING_LOBBY_TOAST_STORAGE_KEY,
  readPendingLobbyToast,
  setPendingLobbyToast,
} from "@/lib/lobby-creation";

describe("pending lobby toast storage", () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  it("round-trips a created toast", () => {
    setPendingLobbyToast({ type: "created" });

    expect(readPendingLobbyToast()).toEqual({ type: "created" });
  });

  it("round-trips a review-copy toast with a match id", () => {
    setPendingLobbyToast({
      type: "review-copy",
      roundNumber: 7,
      matchId: "match-1",
    });

    expect(readPendingLobbyToast()).toEqual({
      type: "review-copy",
      roundNumber: 7,
      matchId: "match-1",
    });
  });

  it("omits a missing match id from a review-copy toast", () => {
    setPendingLobbyToast({ type: "review-copy", roundNumber: 3 });

    expect(readPendingLobbyToast()).toEqual({
      type: "review-copy",
      roundNumber: 3,
      matchId: undefined,
    });
  });

  it("round-trips a replay-save toast", () => {
    setPendingLobbyToast({
      type: "replay-save",
      roundNumber: 2,
      timeMs: 45000,
      replayId: "replay-abc",
    });

    expect(readPendingLobbyToast()).toEqual({
      type: "replay-save",
      roundNumber: 2,
      timeMs: 45000,
      replayId: "replay-abc",
    });
  });

  it("returns null when nothing is stored", () => {
    expect(readPendingLobbyToast()).toBeNull();
  });

  it("returns null for malformed JSON", () => {
    sessionStorage.setItem(PENDING_LOBBY_TOAST_STORAGE_KEY, "{not-json");

    expect(readPendingLobbyToast()).toBeNull();
  });

  it("returns null for non-object payloads", () => {
    sessionStorage.setItem(PENDING_LOBBY_TOAST_STORAGE_KEY, JSON.stringify([1, 2]));

    expect(readPendingLobbyToast()).toBeNull();
  });

  it("returns null for unknown toast types", () => {
    sessionStorage.setItem(
      PENDING_LOBBY_TOAST_STORAGE_KEY,
      JSON.stringify({ type: "other" }),
    );

    expect(readPendingLobbyToast()).toBeNull();
  });

  it("returns null when required review-copy fields are missing", () => {
    sessionStorage.setItem(
      PENDING_LOBBY_TOAST_STORAGE_KEY,
      JSON.stringify({ type: "review-copy" }),
    );

    expect(readPendingLobbyToast()).toBeNull();
  });

  it("returns null when required replay-save fields are missing", () => {
    sessionStorage.setItem(
      PENDING_LOBBY_TOAST_STORAGE_KEY,
      JSON.stringify({ type: "replay-save", roundNumber: 1, timeMs: 10 }),
    );

    expect(readPendingLobbyToast()).toBeNull();
  });

  it("ignores non-string match ids", () => {
    sessionStorage.setItem(
      PENDING_LOBBY_TOAST_STORAGE_KEY,
      JSON.stringify({ type: "review-copy", roundNumber: 4, matchId: 99 }),
    );

    expect(readPendingLobbyToast()).toEqual({
      type: "review-copy",
      roundNumber: 4,
      matchId: undefined,
    });
  });

  it("clears the stored toast", () => {
    setPendingLobbyToast({ type: "created" });

    clearPendingLobbyToast();

    expect(sessionStorage.getItem(PENDING_LOBBY_TOAST_STORAGE_KEY)).toBeNull();
    expect(readPendingLobbyToast()).toBeNull();
  });
});
