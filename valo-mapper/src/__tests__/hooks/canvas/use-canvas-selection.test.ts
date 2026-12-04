import { act, renderHook } from "@testing-library/react";
import {
  useCanvasActions,
  useCanvasSelectionState,
} from "@/contexts/canvas-context";
import { useSettings } from "@/contexts/settings-context";
import { useCanvasSelection } from "@/hooks/canvas/use-canvas-selection";
import { canvasMarqueeStore } from "@/lib/canvas-marquee-store";
import type { AgentCanvas } from "@/lib/types";
import type { KonvaEventObject } from "konva/lib/Node";
import type { Stage } from "konva/lib/Stage";

jest.mock("@/contexts/canvas-context", () => ({
  useCanvasActions: jest.fn(),
  useCanvasSelectionState: jest.fn(),
}));

jest.mock("@/contexts/settings-context", () => ({
  useSettings: jest.fn(),
}));

const mockUseCanvasActions = jest.mocked(useCanvasActions);
const mockUseCanvasSelectionState = jest.mocked(useCanvasSelectionState);
const mockUseSettings = jest.mocked(useSettings);

const iconSettings = {
  scale: 100,
  borderOpacity: 0.5,
  borderWidth: 2,
  radius: 4,
  allyColor: "#42EEC7",
  enemyColor: "#FF4655",
};

const createAgent = (
  id: string,
  overrides: Partial<AgentCanvas> = {},
): AgentCanvas => ({
  id,
  name: "Jett",
  role: "Duelist",
  isAlly: true,
  x: 0,
  y: 0,
  ...overrides,
});

type StageMock = {
  getPointerPosition: jest.Mock;
  setPointersPositions: jest.Mock;
  position: jest.Mock;
  scaleX: jest.Mock;
  container: jest.Mock;
  findOne: jest.Mock;
};

const createStage = (
  pointer: { x: number; y: number } = { x: 0, y: 0 },
  containerRect = { left: 0, top: 0, right: 800, bottom: 600 },
): StageMock => {
  let currentPointer = pointer;

  return {
    getPointerPosition: jest.fn(() => currentPointer),
    setPointersPositions: jest.fn((event: MouseEvent) => {
      currentPointer = { x: event.clientX, y: event.clientY };
    }),
    position: jest.fn(() => ({ x: 0, y: 0 })),
    scaleX: jest.fn(() => 1),
    container: jest.fn(() => ({
      getBoundingClientRect: () => containerRect,
    })),
    findOne: jest.fn(() => null),
  };
};

const setup = (agents: AgentCanvas[] = []) => {
  const setSelectedCanvasItems = jest.fn();
  const collections = {
    agentsOnCanvas: agents,
    abilitiesOnCanvas: [],
    textsOnCanvas: [],
    imagesOnCanvas: [],
    toolIconsOnCanvas: [],
  };

  mockUseCanvasActions.mockReturnValue({
    getLatestEntities: () => collections,
    getRegisteredNode: jest.fn(),
  } as unknown as ReturnType<typeof useCanvasActions>);
  mockUseCanvasSelectionState.mockReturnValue({
    setSelectedCanvasItems,
  } as unknown as ReturnType<typeof useCanvasSelectionState>);
  mockUseSettings.mockReturnValue({
    agentsSettings: iconSettings,
    abilitiesSettings: iconSettings,
  } as unknown as ReturnType<typeof useSettings>);

  return { setSelectedCanvasItems };
};

const createMouseDownEvent = (
  target: unknown,
  { clientX = 100, clientY = 100, button = 2 } = {},
): KonvaEventObject<MouseEvent> =>
  ({
    evt: { clientX, clientY, button, preventDefault: jest.fn() },
    target,
  }) as unknown as KonvaEventObject<MouseEvent>;

const dispatchWindowMouse = (
  type: "mousemove" | "mouseup",
  clientX: number,
  clientY: number,
) => {
  window.dispatchEvent(new MouseEvent(type, { clientX, clientY }));
};

describe("useCanvasSelection", () => {
  const originalRaf = global.requestAnimationFrame;
  const originalCancelRaf = global.cancelAnimationFrame;
  let nextFrameId = 0;

  beforeEach(() => {
    jest.useFakeTimers();
    nextFrameId = 0;
    global.requestAnimationFrame = jest.fn((callback: FrameRequestCallback) => {
      callback(0);
      return ++nextFrameId;
    }) as unknown as typeof requestAnimationFrame;
    global.cancelAnimationFrame = jest.fn();
    canvasMarqueeStore.set(null);
  });

  afterEach(() => {
    jest.clearAllTimers();
    jest.useRealTimers();
    global.requestAnimationFrame = originalRaf;
    global.cancelAnimationFrame = originalCancelRaf;
    canvasMarqueeStore.set(null);
  });

  it("ignores right clicks while disabled", () => {
    setup();
    const stage = createStage();
    const onRightClick = jest.fn();
    const { result } = renderHook(() =>
      useCanvasSelection({
        stageRef: { current: stage as unknown as Stage },
        enabled: false,
        onRightClick,
      }),
    );

    const event = createMouseDownEvent(stage);
    act(() => {
      result.current.handleRightMouseDown(event);
    });

    expect(event.evt.preventDefault).not.toHaveBeenCalled();
    expect(canvasMarqueeStore.getSnapshot()).toBeNull();
  });

  it("ignores non-right mouse buttons", () => {
    setup();
    const stage = createStage();
    const { result } = renderHook(() =>
      useCanvasSelection({
        stageRef: { current: stage as unknown as Stage },
        enabled: true,
        onRightClick: jest.fn(),
      }),
    );

    const event = createMouseDownEvent(stage, { button: 0 });
    act(() => {
      result.current.handleRightMouseDown(event);
    });

    expect(event.evt.preventDefault).not.toHaveBeenCalled();
  });

  it("selects items fully inside the marquee", () => {
    const { setSelectedCanvasItems } = setup([
      createAgent("inside", { x: 200, y: 200 }),
      createAgent("outside", { x: 400, y: 400 }),
    ]);
    const stage = createStage({ x: 100, y: 100 });
    const { result } = renderHook(() =>
      useCanvasSelection({
        stageRef: { current: stage as unknown as Stage },
        enabled: true,
        onRightClick: jest.fn(),
      }),
    );

    act(() => {
      result.current.handleRightMouseDown(createMouseDownEvent(stage));
    });

    act(() => {
      dispatchWindowMouse("mousemove", 300, 300);
    });

    expect(canvasMarqueeStore.getSnapshot()).toEqual({
      x: 100,
      y: 100,
      width: 200,
      height: 200,
    });

    act(() => {
      dispatchWindowMouse("mouseup", 300, 300);
    });

    expect(setSelectedCanvasItems).toHaveBeenCalledWith([
      { id: "inside", type: "agent" },
    ]);
    expect(canvasMarqueeStore.getSnapshot()).toBeNull();
  });

  it("opens the context menu on a click without dragging", () => {
    setup([createAgent("agent-1")]);
    const stage = createStage();
    const targetNode = { id: () => "agent-1" };
    const onRightClick = jest.fn();
    const { result } = renderHook(() =>
      useCanvasSelection({
        stageRef: { current: stage as unknown as Stage },
        enabled: true,
        onRightClick,
      }),
    );

    act(() => {
      result.current.handleRightMouseDown(createMouseDownEvent(targetNode));
    });
    act(() => {
      dispatchWindowMouse("mouseup", 100, 100);
    });

    expect(onRightClick).toHaveBeenCalledWith(targetNode, { x: 100, y: 100 });
  });

  it("uses a null target when the right click starts on the stage", () => {
    setup();
    const stage = createStage();
    const onRightClick = jest.fn();
    const { result } = renderHook(() =>
      useCanvasSelection({
        stageRef: { current: stage as unknown as Stage },
        enabled: true,
        onRightClick,
      }),
    );

    act(() => {
      result.current.handleRightMouseDown(createMouseDownEvent(stage));
    });
    act(() => {
      dispatchWindowMouse("mouseup", 100, 100);
    });

    expect(onRightClick).toHaveBeenCalledWith(null, { x: 100, y: 100 });
  });

  it("does not open the context menu when released outside the stage", () => {
    setup();
    const stage = createStage(undefined, {
      left: 200,
      top: 200,
      right: 800,
      bottom: 700,
    });
    const onRightClick = jest.fn();
    const { result } = renderHook(() =>
      useCanvasSelection({
        stageRef: { current: stage as unknown as Stage },
        enabled: true,
        onRightClick,
      }),
    );

    act(() => {
      result.current.handleRightMouseDown(createMouseDownEvent(stage));
    });
    act(() => {
      dispatchWindowMouse("mouseup", 101, 101);
    });

    expect(onRightClick).not.toHaveBeenCalled();
  });

  it("tracks world coordinates through stage pan and zoom", () => {
    const { setSelectedCanvasItems } = setup([
      createAgent("inside", { x: 100, y: 100 }),
    ]);
    const stage = createStage({ x: 110, y: 120 });
    stage.position.mockReturnValue({ x: 10, y: 20 });
    stage.scaleX.mockReturnValue(2);
    const { result } = renderHook(() =>
      useCanvasSelection({
        stageRef: { current: stage as unknown as Stage },
        enabled: true,
        onRightClick: jest.fn(),
      }),
    );

    act(() => {
      result.current.handleRightMouseDown(createMouseDownEvent(stage));
    });
    act(() => {
      dispatchWindowMouse("mousemove", 310, 320);
    });

    expect(canvasMarqueeStore.getSnapshot()).toEqual({
      x: 50,
      y: 50,
      width: 100,
      height: 100,
    });

    act(() => {
      dispatchWindowMouse("mouseup", 310, 320);
    });

    expect(setSelectedCanvasItems).toHaveBeenCalledWith([
      { id: "inside", type: "agent" },
    ]);
  });

  it("cancels an active marquee", () => {
    const { setSelectedCanvasItems } = setup([createAgent("agent-1")]);
    const stage = createStage();
    const onRightClick = jest.fn();
    const { result } = renderHook(() =>
      useCanvasSelection({
        stageRef: { current: stage as unknown as Stage },
        enabled: true,
        onRightClick,
      }),
    );

    act(() => {
      result.current.handleRightMouseDown(createMouseDownEvent(stage));
      dispatchWindowMouse("mousemove", 300, 300);
    });
    expect(canvasMarqueeStore.getSnapshot()).not.toBeNull();

    act(() => {
      result.current.cancel();
    });

    expect(canvasMarqueeStore.getSnapshot()).toBeNull();

    act(() => {
      dispatchWindowMouse("mouseup", 300, 300);
    });

    expect(setSelectedCanvasItems).not.toHaveBeenCalled();
    expect(onRightClick).not.toHaveBeenCalled();
  });

  it("cancels and clears the marquee when disabled", () => {
    setup([createAgent("agent-1")]);
    const stage = createStage();
    const { result, rerender } = renderHook(
      ({ enabled }: { enabled: boolean }) =>
        useCanvasSelection({
          stageRef: { current: stage as unknown as Stage },
          enabled,
          onRightClick: jest.fn(),
        }),
      { initialProps: { enabled: true } },
    );

    act(() => {
      result.current.handleRightMouseDown(createMouseDownEvent(stage));
      dispatchWindowMouse("mousemove", 300, 300);
    });
    expect(canvasMarqueeStore.getSnapshot()).not.toBeNull();

    rerender({ enabled: false });

    expect(canvasMarqueeStore.getSnapshot()).toBeNull();
  });

  it("suppresses the native context menu briefly after a drag", () => {
    setup();
    const stage = createStage();
    const { result } = renderHook(() =>
      useCanvasSelection({
        stageRef: { current: stage as unknown as Stage },
        enabled: true,
        onRightClick: jest.fn(),
      }),
    );

    act(() => {
      result.current.handleRightMouseDown(createMouseDownEvent(stage));
      dispatchWindowMouse("mouseup", 100, 100);
    });

    const duringSuppression = new MouseEvent("contextmenu", {
      cancelable: true,
    });
    window.dispatchEvent(duringSuppression);
    expect(duringSuppression.defaultPrevented).toBe(true);

    act(() => {
      jest.advanceTimersByTime(500);
    });

    const afterSuppression = new MouseEvent("contextmenu", {
      cancelable: true,
    });
    window.dispatchEvent(afterSuppression);
    expect(afterSuppression.defaultPrevented).toBe(false);
  });

  it("cleans up window listeners and the marquee on unmount", () => {
    const { setSelectedCanvasItems } = setup([createAgent("agent-1")]);
    const stage = createStage();
    const onRightClick = jest.fn();
    const { result, unmount } = renderHook(() =>
      useCanvasSelection({
        stageRef: { current: stage as unknown as Stage },
        enabled: true,
        onRightClick,
      }),
    );

    act(() => {
      result.current.handleRightMouseDown(createMouseDownEvent(stage));
      dispatchWindowMouse("mousemove", 300, 300);
    });

    unmount();
    expect(canvasMarqueeStore.getSnapshot()).toBeNull();

    dispatchWindowMouse("mouseup", 300, 300);
    expect(setSelectedCanvasItems).not.toHaveBeenCalled();
    expect(onRightClick).not.toHaveBeenCalled();
  });
});
