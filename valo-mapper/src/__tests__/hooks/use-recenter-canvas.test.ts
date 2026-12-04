import { act, renderHook } from "@testing-library/react";
import type { MapStageHandle } from "@/components/canvas";
import { useRecenterCanvas } from "@/hooks/use-recenter-canvas";
import { useIsMobile } from "@/hooks/use-mobile";
import { getCanvasFitScale } from "@/lib/canvas-scale";

jest.mock("@/hooks/use-mobile", () => ({
  useIsMobile: jest.fn(),
}));

jest.mock("@/lib/canvas-scale", () => ({
  getCanvasFitScale: jest.fn(),
}));

const mockUseIsMobile = jest.mocked(useIsMobile);
const mockGetCanvasFitScale = jest.mocked(getCanvasFitScale);

type FakeStage = {
  container: () => {
    parentElement: { offsetWidth: number; offsetHeight: number } | null;
    offsetWidth: number;
    offsetHeight: number;
  };
  width: () => number;
  height: () => number;
  position: jest.Mock;
  scale: jest.Mock;
  batchDraw: jest.Mock;
};

const createStage = (): FakeStage => ({
  container: () => ({
    parentElement: { offsetWidth: 800, offsetHeight: 600 },
    offsetWidth: 100,
    offsetHeight: 100,
  }),
  width: () => 2560,
  height: () => 1440,
  position: jest.fn(),
  scale: jest.fn(),
  batchDraw: jest.fn(),
});

const createHandle = (stage: FakeStage | null): MapStageHandle =>
  ({
    stage,
    handleDragMove: jest.fn(),
  }) as unknown as MapStageHandle;

describe("useRecenterCanvas", () => {
  beforeEach(() => {
    mockUseIsMobile.mockReturnValue(false);
    mockGetCanvasFitScale.mockReturnValue(0.5);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it("centers and scales the stage to the host element", () => {
    const stage = createStage();
    const handle = createHandle(stage);
    const { result } = renderHook(() =>
      useRecenterCanvas({ current: handle }),
    );

    act(() => {
      result.current();
    });

    expect(mockGetCanvasFitScale).toHaveBeenCalledWith(800, 600, false);
    expect(stage.position).toHaveBeenCalledWith({ x: -240, y: -60 });
    expect(stage.scale).toHaveBeenCalledWith({ x: 0.5, y: 0.5 });
    expect(stage.batchDraw).toHaveBeenCalledTimes(1);
    expect(handle.handleDragMove).toHaveBeenCalledTimes(1);
  });

  it("falls back to the container dimensions when there is no host", () => {
    const stage = createStage();
    stage.container = () => ({
      parentElement: null,
      offsetWidth: 640,
      offsetHeight: 480,
    });
    const { result } = renderHook(() =>
      useRecenterCanvas({ current: createHandle(stage) }),
    );

    act(() => {
      result.current();
    });

    expect(mockGetCanvasFitScale).toHaveBeenCalledWith(640, 480, false);
  });

  it("passes the mobile layout flag through", () => {
    mockUseIsMobile.mockReturnValue(true);
    const { result } = renderHook(() =>
      useRecenterCanvas({ current: createHandle(createStage()) }),
    );

    act(() => {
      result.current();
    });

    expect(mockGetCanvasFitScale).toHaveBeenCalledWith(800, 600, true);
  });

  it("does nothing when there is no stage ref", () => {
    const { result } = renderHook(() => useRecenterCanvas(undefined));

    act(() => {
      result.current();
    });

    expect(mockGetCanvasFitScale).not.toHaveBeenCalled();
  });

  it("does nothing when the stage is not mounted", () => {
    const { result } = renderHook(() =>
      useRecenterCanvas({ current: createHandle(null) }),
    );

    act(() => {
      result.current();
    });

    expect(mockGetCanvasFitScale).not.toHaveBeenCalled();
  });
});
