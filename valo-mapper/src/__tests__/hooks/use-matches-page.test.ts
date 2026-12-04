import { act, renderHook } from "@testing-library/react";
import { useMatchesPage } from "@/hooks/use-matches-page";
import { useFirebaseAuth } from "@/hooks/use-firebase-auth";
import { useUser } from "@/hooks/api/use-user";
import { useMatches } from "@/hooks/api/use-matches";
import {
  ALL_MATCH_QUEUE_FILTER,
  DEFAULT_MATCH_QUEUE_FILTER,
} from "@/lib/consts";
import type { MatchPreview } from "@/lib/types";

jest.mock("@/hooks/use-firebase-auth", () => ({
  useFirebaseAuth: jest.fn(),
}));

jest.mock("@/hooks/api/use-user", () => ({
  useUser: jest.fn(),
}));

jest.mock("@/hooks/api/use-matches", () => ({
  useMatches: jest.fn(),
}));

const mockUseFirebaseAuth = jest.mocked(useFirebaseAuth);
const mockUseUser = jest.mocked(useUser);
const mockUseMatches = jest.mocked(useMatches);

const createMatch = (overrides: Partial<MatchPreview>): MatchPreview => ({
  matchId: "match-1",
  playedAt: 1,
  queueLabel: "Competitive",
  mapId: "ascent",
  mapName: "Ascent",
  result: "Win",
  teamScore: 13,
  enemyScore: 9,
  kills: 20,
  deaths: 10,
  assists: 5,
  personalScore: 4200,
  agentId: "astra-id",
  agentName: "Astra",
  ...overrides,
});

const competitive = createMatch({ matchId: "competitive-1" });
const unrated = createMatch({
  matchId: "unrated-1",
  queueLabel: "Unrated",
});

const refetchMatches = jest.fn();
const fetchNextMatchesPage = jest.fn();

const setAuthUser = (user: unknown) => {
  mockUseFirebaseAuth.mockReturnValue({
    user,
    loading: false,
  } as unknown as ReturnType<typeof useFirebaseAuth>);
};

const setProfile = (profile: unknown, isLoading = false) => {
  mockUseUser.mockReturnValue({
    data: profile,
    isLoading,
  } as unknown as ReturnType<typeof useUser>);
};

const setMatchesResult = (
  overrides: Partial<ReturnType<typeof useMatches>> = {},
) => {
  mockUseMatches.mockReturnValue({
    matches: [competitive, unrated],
    pagination: { total: 2 },
    isLoading: false,
    isError: false,
    error: null,
    refetch: refetchMatches,
    fetchNextPage: fetchNextMatchesPage,
    hasNextPage: true,
    isFetchingNextPage: false,
    isFetchNextPageError: false,
    ...overrides,
  } as unknown as ReturnType<typeof useMatches>);
};

describe("useMatchesPage", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setAuthUser({ uid: "firebase-1" });
    setProfile({ rsoSubjectId: "rso-1" });
    setMatchesResult();
  });

  it("loads matches only for signed-in RSO users", () => {
    const { result } = renderHook(() => useMatchesPage());

    expect(result.current.firebaseUser).toEqual({ uid: "firebase-1" });
    expect(result.current.isRSOUser).toBe(true);
    expect(result.current.canLoadMatches).toBe(true);
    expect(mockUseMatches).toHaveBeenCalledWith(true, 10);
  });

  it("does not load matches without a signed-in user", () => {
    setAuthUser(null);

    const { result } = renderHook(() => useMatchesPage());

    expect(result.current.canLoadMatches).toBe(false);
    expect(mockUseMatches).toHaveBeenCalledWith(false, 10);
  });

  it("does not load matches without an RSO link", () => {
    setProfile({ firebaseUid: "firebase-1" });

    const { result } = renderHook(() => useMatchesPage());

    expect(result.current.isRSOUser).toBe(false);
    expect(result.current.canLoadMatches).toBe(false);
  });

  it("reports page loading while auth or the profile is loading", () => {
    mockUseFirebaseAuth.mockReturnValue({
      user: null,
      loading: true,
    } as unknown as ReturnType<typeof useFirebaseAuth>);
    setProfile(null, true);

    const { result } = renderHook(() => useMatchesPage());

    expect(result.current.isPageLoading).toBe(true);
  });

  it("filters matches by the default queue", () => {
    const { result } = renderHook(() => useMatchesPage());

    expect(result.current.queueFilter).toBe(DEFAULT_MATCH_QUEUE_FILTER);
    expect(result.current.matches).toEqual([competitive]);
    expect(result.current.totalMatches).toBe(2);
    expect(result.current.hasMoreMatches).toBe(true);
  });

  it("switches queue filters and ignores unknown values", () => {
    const { result } = renderHook(() => useMatchesPage());

    act(() => {
      result.current.selectQueueFilter(ALL_MATCH_QUEUE_FILTER);
    });
    expect(result.current.queueFilter).toBe(ALL_MATCH_QUEUE_FILTER);
    expect(result.current.matches).toEqual([competitive, unrated]);

    act(() => {
      result.current.selectQueueFilter("not-a-queue");
    });
    expect(result.current.queueFilter).toBe(ALL_MATCH_QUEUE_FILTER);
  });

  it("prunes expanded matches that are hidden by a queue filter", () => {
    const { result } = renderHook(() => useMatchesPage());

    act(() => {
      result.current.setExpandedMatches(["competitive-1", "unrated-1"]);
    });
    expect(result.current.expandedMatchIds).toEqual([
      "competitive-1",
      "unrated-1",
    ]);

    act(() => {
      result.current.selectQueueFilter("Unrated");
    });

    expect(result.current.expandedMatchIds).toEqual(["unrated-1"]);
  });

  it("keeps expanded matches when switching to all queues", () => {
    const { result } = renderHook(() => useMatchesPage());

    act(() => {
      result.current.setExpandedMatches(["competitive-1", "unrated-1"]);
      result.current.selectQueueFilter(ALL_MATCH_QUEUE_FILTER);
    });

    expect(result.current.expandedMatchIds).toEqual([
      "competitive-1",
      "unrated-1",
    ]);
  });

  it("defaults the selected round for newly expanded matches", () => {
    const { result } = renderHook(() => useMatchesPage());

    act(() => {
      result.current.selectRound("match-1", 5);
      result.current.setExpandedMatches(["match-1", "match-2"]);
    });

    expect(result.current.selectedRoundByMatch).toEqual({
      "match-1": 5,
      "match-2": 1,
    });
  });

  it("selects a round for a match", () => {
    const { result } = renderHook(() => useMatchesPage());

    act(() => {
      result.current.selectRound("match-1", 8);
    });

    expect(result.current.selectedRoundByMatch["match-1"]).toBe(8);
  });

  it("forwards refresh and pagination helpers", () => {
    const { result } = renderHook(() => useMatchesPage());

    result.current.refetchMatches();
    result.current.fetchNextMatchesPage();

    expect(refetchMatches).toHaveBeenCalledTimes(1);
    expect(fetchNextMatchesPage).toHaveBeenCalledTimes(1);
  });
});
