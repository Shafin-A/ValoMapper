import { act, renderHook } from "@testing-library/react";
import type { MapStageHandle } from "@/components/canvas";
import { useScreenshot } from "@/hooks/use-screenshot";
import { toast } from "sonner";

jest.mock("sonner", () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn(),
  },
}));

const mockToast = jest.mocked(toast);

type FakeGroup = {
  getClassName: () => string;
  opacity: () => number;
  hide: jest.Mock;
  show: jest.Mock;
};

const createGroup = (opacity = 0.5): FakeGroup => ({
  getClassName: () => "Group",
  opacity: () => opacity,
  hide: jest.fn(),
  show: jest.fn(),
});

const createStage = (deleteZone: FakeGroup | null = createGroup()) => {
  const layer = {
    getChildren: () => (deleteZone ? [deleteZone] : []),
  };
  const stage = {
    getLayers: jest.fn(() => [layer]),
    position: jest.fn(),
    scale: jest.fn(),
    toDataURL: jest.fn(() => "data:image/png;base64,image"),
    batchDraw: jest.fn(),
  };
  stage.position
    .mockReturnValueOnce({ x: 12, y: 34 })
    .mockReturnValue(undefined);
  stage.scale.mockReturnValueOnce({ x: 0.5, y: 0.5 }).mockReturnValue(undefined);
  return stage;
};

const createHandle = (stage: unknown): MapStageHandle =>
  ({ stage, handleDragMove: jest.fn() }) as unknown as MapStageHandle;

describe("useScreenshot", () => {
  let clickSpy: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    clickSpy = jest
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => undefined);
  });

  afterEach(() => {
    clickSpy.mockRestore();
  });

  it("exports the stage at full resolution and restores the view", () => {
    const deleteZone = createGroup();
    const stage = createStage(deleteZone);
    const { result } = renderHook(() =>
      useScreenshot({ current: createHandle(stage) }),
    );

    act(() => {
      result.current();
    });

    expect(deleteZone.hide).toHaveBeenCalledTimes(1);
    expect(deleteZone.show).toHaveBeenCalledTimes(1);
    expect(stage.position).toHaveBeenNthCalledWith(1);
    expect(stage.position).toHaveBeenNthCalledWith(2, { x: 0, y: 0 });
    expect(stage.position).toHaveBeenNthCalledWith(3, { x: 12, y: 34 });
    expect(stage.scale).toHaveBeenNthCalledWith(2, { x: 1, y: 1 });
    expect(stage.scale).toHaveBeenNthCalledWith(3, { x: 0.5, y: 0.5 });
    expect(stage.toDataURL).toHaveBeenCalledWith(
      expect.objectContaining({
        x: 0,
        y: 0,
        pixelRatio: 2,
        mimeType: "image/png",
      }),
    );
    expect(stage.batchDraw).toHaveBeenCalledTimes(1);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(mockToast.success).toHaveBeenCalledTimes(1);
    expect(mockToast.success).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        description: expect.stringMatching(
          /^valomapper-\d{4}-\d{2}-\d{2}-\d{2}-\d{2}-\d{2}\.png$/,
        ),
      }),
    );
  });

  it("still exports when there is no delete zone layer", () => {
    const stage = createStage(null);
    const { result } = renderHook(() =>
      useScreenshot({ current: createHandle(stage) }),
    );

    act(() => {
      result.current();
    });

    expect(stage.toDataURL).toHaveBeenCalledTimes(1);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(mockToast.success).toHaveBeenCalledTimes(1);
  });

  it("does nothing when there is no stage ref", () => {
    const { result } = renderHook(() => useScreenshot(undefined));

    act(() => {
      result.current();
    });

    expect(clickSpy).not.toHaveBeenCalled();
    expect(mockToast.success).not.toHaveBeenCalled();
    expect(mockToast.error).not.toHaveBeenCalled();
  });

  it("does nothing when the stage is not mounted", () => {
    const { result } = renderHook(() =>
      useScreenshot({ current: createHandle(null) }),
    );

    act(() => {
      result.current();
    });

    expect(clickSpy).not.toHaveBeenCalled();
    expect(mockToast.success).not.toHaveBeenCalled();
  });

  it("reports an error when the export fails", () => {
    const stage = createStage();
    stage.toDataURL.mockImplementation(() => {
      throw new Error("export failed");
    });
    const { result } = renderHook(() =>
      useScreenshot({ current: createHandle(stage) }),
    );

    act(() => {
      result.current();
    });

    expect(mockToast.error).toHaveBeenCalledTimes(1);
    expect(mockToast.success).not.toHaveBeenCalled();
    expect(clickSpy).not.toHaveBeenCalled();
  });
});
