import { act, renderHook } from "@testing-library/react";
import Konva from "konva";
import { usePhaseTransitions } from "@/hooks/canvas/use-phase-transitions";
import type { AgentCanvas, PhaseState } from "@/lib/types";

jest.mock("konva", () => ({
  __esModule: true,
  default: {
    Tween: jest.fn(),
    Easings: { EaseInOut: "ease-in-out" },
  },
}));

const mockTween = jest.mocked(Konva.Tween);

const createAgent = (id: string, x = 0, y = 0): AgentCanvas => ({
  id,
  name: "Jett",
  role: "Duelist",
  isAlly: true,
  x,
  y,
});

const createPhase = (agents: AgentCanvas[]): PhaseState => ({
  agentsOnCanvas: agents,
  abilitiesOnCanvas: [],
  drawLines: [],
  connectingLines: [],
  textsOnCanvas: [],
  imagesOnCanvas: [],
  toolIconsOnCanvas: [],
});

const createNode = () =>
  ({ destroy: jest.fn() }) as unknown as Konva.Node;

type TweenConfig = {
  node: Konva.Node;
  duration: number;
  easing: unknown;
  x?: number;
  y?: number;
  opacity?: number;
  onFinish?: () => void;
};

const tweenConfig = (index: number): TweenConfig =>
  mockTween.mock.calls[index][0] as TweenConfig;

const tweenPlay = (index: number): jest.Mock =>
  (mockTween.mock.results[index].value as { play: jest.Mock }).play;

describe("usePhaseTransitions", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    mockTween.mockImplementation(
      () =>
        ({
          play: jest.fn(),
        }) as unknown as Konva.Tween,
    );
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("registers, resolves, and unregisters nodes", () => {
    const { result } = renderHook(() => usePhaseTransitions());
    const node = createNode();

    act(() => {
      result.current.registerNode("agent-1", node);
    });
    expect(result.current.getRegisteredNode("agent-1")).toBe(node);

    act(() => {
      result.current.unregisterNode("agent-1");
    });
    expect(result.current.getRegisteredNode("agent-1")).toBeUndefined();
  });

  it("tweens agents into the next phase and resolves after the duration", async () => {
    const { result } = renderHook(() => usePhaseTransitions());
    const node = createNode();
    result.current.registerNode("agent-1", node);
    const fromPhase = createPhase([createAgent("agent-1", 0, 0)]);
    const toPhase = createPhase([createAgent("agent-1", 100, 200)]);

    let resolved = false;
    const transition = result.current
      .transitionToPhase(fromPhase, toPhase, 50)
      .then(() => {
        resolved = true;
      });

    expect(mockTween).toHaveBeenCalledTimes(1);
    expect(tweenConfig(0)).toMatchObject({
      node,
      duration: 0.05,
      easing: "ease-in-out",
      x: 100,
      y: 200,
      opacity: 1,
    });
    expect(tweenPlay(0)).toHaveBeenCalledTimes(1);

    jest.advanceTimersByTime(49);
    await Promise.resolve();
    expect(resolved).toBe(false);

    jest.advanceTimersByTime(1);
    await transition;
    expect(resolved).toBe(true);
  });

  it("fades out agents missing from the next phase and destroys their nodes", () => {
    const { result } = renderHook(() => usePhaseTransitions());
    const node = createNode();
    result.current.registerNode("agent-1", node);
    const fromPhase = createPhase([createAgent("agent-1")]);
    const toPhase = createPhase([]);

    void result.current.transitionToPhase(fromPhase, toPhase, 10);

    expect(tweenConfig(0)).toMatchObject({
      node,
      duration: 0.01,
      easing: "ease-in-out",
      opacity: 0,
    });

    act(() => {
      tweenConfig(0).onFinish?.();
    });

    expect(node.destroy).toHaveBeenCalledTimes(1);
    expect(result.current.getRegisteredNode("agent-1")).toBeUndefined();
  });

  it("skips agents that have no registered node", async () => {
    const { result } = renderHook(() => usePhaseTransitions());
    const fromPhase = createPhase([createAgent("missing")]);
    const toPhase = createPhase([createAgent("missing", 50, 50)]);

    const transition = result.current.transitionToPhase(fromPhase, toPhase, 5);

    expect(mockTween).not.toHaveBeenCalled();

    jest.advanceTimersByTime(5);
    await expect(transition).resolves.toBeUndefined();
  });

  it("uses a 200ms default duration", async () => {
    const { result } = renderHook(() => usePhaseTransitions());
    result.current.registerNode("agent-1", createNode());

    const transition = result.current.transitionToPhase(
      createPhase([createAgent("agent-1")]),
      createPhase([createAgent("agent-1", 10, 10)]),
    );

    expect(tweenConfig(0).duration).toBe(0.2);

    jest.advanceTimersByTime(200);
    await expect(transition).resolves.toBeUndefined();
  });
});
