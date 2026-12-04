import {
  DEMO_REPLAY_ID,
  clearReplaySession,
  getReplaySession,
  saveReplaySession,
} from "@/lib/replay/session-store";
import { getReplay, putReplay, deleteReplay } from "@/lib/replay/idb";
import { DemoReplayDataSource } from "@/lib/replay/demo-source";
import { fetchReplayById } from "@/lib/replay/vrf-source";
import type { ReplayMatch } from "@/lib/replay/types";

jest.mock("@/lib/replay/idb", () => ({
  getReplay: jest.fn(),
  putReplay: jest.fn(),
  deleteReplay: jest.fn(),
}));

jest.mock("@/lib/replay/demo-source", () => ({
  DemoReplayDataSource: jest.fn(),
}));

jest.mock("@/lib/replay/vrf-source", () => ({
  fetchReplayById: jest.fn(),
}));

const mockGetReplay = jest.mocked(getReplay);
const mockPutReplay = jest.mocked(putReplay);
const mockDeleteReplay = jest.mocked(deleteReplay);
const mockDemoDataSource = jest.mocked(DemoReplayDataSource);
const mockFetchReplayById = jest.mocked(fetchReplayById);

const loadDemo = jest.fn();

const createMatch = (
  replayId?: string,
  source: ReplayMatch["source"] = "vrf",
): ReplayMatch =>
  ({
    matchId: replayId ?? "generated",
    mapId: "ascent",
    mapName: "Ascent",
    queueLabel: "Replay",
    gameStartAt: "",
    totalRounds: 0,
    players: [],
    rounds: [],
    source,
    replayId,
  }) as unknown as ReplayMatch;

const demoMatch = createMatch(DEMO_REPLAY_ID, "demo");
const options = { locale: "en-US" } as never;

describe("replay session store fallbacks", () => {
  beforeEach(async () => {
    mockGetReplay.mockResolvedValue(null);
    mockPutReplay.mockResolvedValue(true);
    mockDeleteReplay.mockResolvedValue(undefined);
    mockFetchReplayById.mockResolvedValue(null);
    loadDemo.mockResolvedValue(demoMatch);
    mockDemoDataSource.mockImplementation(
      () =>
        ({
          loadDemo,
        }) as unknown as DemoReplayDataSource,
    );

    // The session module keeps a tab-scoped memory cache; clear the demo entry
    // so each test starts from persisted storage.
    await clearReplaySession(DEMO_REPLAY_ID);
    jest.clearAllMocks();
  });

  it("saves a non-demo session to IndexedDB and memory", async () => {
    const match = createMatch("save-vrf");

    await expect(saveReplaySession(match, "save-vrf")).resolves.toBe(
      "save-vrf",
    );

    expect(mockPutReplay).toHaveBeenCalledWith("save-vrf", match);
    expect(mockDeleteReplay).not.toHaveBeenCalled();

    await expect(getReplaySession("save-vrf")).resolves.toBe(match);
    expect(mockGetReplay).not.toHaveBeenCalled();
  });

  it("keeps a baked demo out of IndexedDB", async () => {
    const match = createMatch(DEMO_REPLAY_ID, "demo");

    await saveReplaySession(match, DEMO_REPLAY_ID);

    expect(mockDeleteReplay).toHaveBeenCalledWith(DEMO_REPLAY_ID);
    expect(mockPutReplay).not.toHaveBeenCalled();
    await expect(getReplaySession(DEMO_REPLAY_ID)).resolves.toBe(match);
  });

  it("uses the match replay id by default", async () => {
    const match = createMatch("default-id");

    await expect(saveReplaySession(match)).resolves.toBe("default-id");

    expect(mockPutReplay).toHaveBeenCalledWith("default-id", match);
  });

  it("generates an id when the match has none", async () => {
    const match = createMatch(undefined);

    const replayId = await saveReplaySession(match);

    expect(replayId).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
    expect(mockPutReplay).toHaveBeenCalledWith(replayId, match);
    await expect(getReplaySession(replayId)).resolves.toBe(match);
  });

  it("generates an id when crypto.randomUUID is unavailable", async () => {
    const descriptor = Object.getOwnPropertyDescriptor(crypto, "randomUUID");

    try {
      Object.defineProperty(crypto, "randomUUID", {
        configurable: true,
        value: undefined,
      });

      const replayId = await saveReplaySession(createMatch(undefined));

      expect(replayId).toMatch(/^replay-\d+-[a-z0-9]+$/);
    } finally {
      if (descriptor) {
        Object.defineProperty(crypto, "randomUUID", descriptor);
      }
    }
  });

  it("restores a non-demo session from IndexedDB into memory", async () => {
    const stored = createMatch("idb-vrf");
    mockGetReplay.mockResolvedValue(stored);

    await expect(getReplaySession("idb-vrf")).resolves.toBe(stored);
    expect(mockGetReplay).toHaveBeenCalledWith("idb-vrf");

    await expect(getReplaySession("idb-vrf")).resolves.toBe(stored);
    expect(mockGetReplay).toHaveBeenCalledTimes(1);
  });

  it("returns a stored demo without regenerating it", async () => {
    const stored = createMatch(DEMO_REPLAY_ID, "demo");
    mockGetReplay.mockResolvedValue(stored);

    await expect(getReplaySession(DEMO_REPLAY_ID)).resolves.toBe(stored);

    expect(mockDemoDataSource).not.toHaveBeenCalled();
    expect(mockDeleteReplay).not.toHaveBeenCalled();
  });

  it("replaces a stale stored demo with the baked demo", async () => {
    const stale = createMatch("old-demo", "vrf");
    mockGetReplay.mockResolvedValue(stale);

    await expect(getReplaySession(DEMO_REPLAY_ID, options)).resolves.toBe(
      demoMatch,
    );

    expect(mockDeleteReplay).toHaveBeenCalledWith(DEMO_REPLAY_ID);
    expect(loadDemo).toHaveBeenCalledWith(options);
  });

  it("loads the demo when nothing is stored", async () => {
    await expect(getReplaySession(DEMO_REPLAY_ID, options)).resolves.toBe(
      demoMatch,
    );

    expect(loadDemo).toHaveBeenCalledWith(options);
    expect(mockDeleteReplay).toHaveBeenCalledWith(DEMO_REPLAY_ID);
    expect(mockFetchReplayById).not.toHaveBeenCalled();
  });

  it("fetches a missing session from the server and caches it", async () => {
    const remote = createMatch("remote-vrf");
    mockFetchReplayById.mockResolvedValue(remote);

    await expect(getReplaySession("remote-vrf", options)).resolves.toBe(
      remote,
    );

    expect(mockFetchReplayById).toHaveBeenCalledWith("remote-vrf", options);
    expect(mockPutReplay).toHaveBeenCalledWith("remote-vrf", remote);

    await expect(getReplaySession("remote-vrf")).resolves.toBe(remote);
    expect(mockFetchReplayById).toHaveBeenCalledTimes(1);
  });

  it("returns null when a missing session cannot be fetched", async () => {
    await expect(getReplaySession("missing-vrf")).resolves.toBeNull();

    expect(mockFetchReplayById).toHaveBeenCalledWith("missing-vrf", undefined);
    expect(mockPutReplay).not.toHaveBeenCalled();
  });

  it("clears the memory and IndexedDB copies", async () => {
    const match = createMatch("clear-vrf");
    await saveReplaySession(match, "clear-vrf");
    jest.clearAllMocks();

    await clearReplaySession("clear-vrf");

    expect(mockDeleteReplay).toHaveBeenCalledWith("clear-vrf");

    const remote = createMatch("clear-vrf");
    mockFetchReplayById.mockResolvedValue(remote);
    await expect(getReplaySession("clear-vrf")).resolves.toBe(remote);
    expect(mockFetchReplayById).toHaveBeenCalledTimes(1);
  });
});
