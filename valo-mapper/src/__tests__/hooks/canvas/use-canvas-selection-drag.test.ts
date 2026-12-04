import { act, renderHook } from "@testing-library/react";
import {
  useCanvasActions,
  useCanvasSelectionState,
} from "@/contexts/canvas-context";
import { useSettings } from "@/contexts/settings-context";
import { useCanvasItemActions } from "@/hooks/canvas/use-canvas-item-actions";
import { useCanvasSelectionDrag } from "@/hooks/canvas/use-canvas-selection-drag";
import { isMobileLayout } from "@/lib/mobile-layout";
import { syncAttachedToolIconNodePositions } from "@/lib/tool-icon";
import { syncAttachedVisionConeNodePositions } from "@/lib/vision-cone-utils";
import type {
  AgentCanvas,
  CanvasSelectionItem,
} from "@/lib/types";
import type Konva from "konva";
import type { KonvaEventObject } from "konva/lib/Node";

jest.mock("@/contexts/canvas-context", () => ({
  useCanvasActions: jest.fn(),
  useCanvasSelectionState: jest.fn(),
}));

jest.mock("@/contexts/settings-context", () => ({
  useSettings: jest.fn(),
}));

jest.mock("@/hooks/canvas/use-canvas-item-actions", () => ({
  useCanvasItemActions: jest.fn(),
}));

jest.mock("@/lib/mobile-layout", () => ({
  isMobileLayout: jest.fn(),
}));

jest.mock("@/lib/tool-icon", () => ({
  syncAttachedToolIconNodePositions: jest.fn(),
}));

jest.mock("@/lib/vision-cone-utils", () => ({
  syncAttachedVisionConeNodePositions: jest.fn(),
}));

const mockUseCanvasActions = jest.mocked(useCanvasActions);
const mockUseCanvasSelectionState = jest.mocked(useCanvasSelectionState);
const mockUseSettings = jest.mocked(useSettings);
const mockUseCanvasItemActions = jest.mocked(useCanvasItemActions);
const mockIsMobileLayout = jest.mocked(isMobileLayout);
const mockSyncToolIcons = jest.mocked(syncAttachedToolIconNodePositions);
const mockSyncVisionCones = jest.mocked(syncAttachedVisionConeNodePositions);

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

type NodeOptions = {
  id: string;
  x?: number;
  y?: number;
  overDelete?: boolean;
};

type NodeMock = {
  id: jest.Mock;
  x: jest.Mock;
  y: jest.Mock;
  position: jest.Mock;
  getAttr: jest.Mock;
  getStage: () => StageMock;
};

type StageMock = {
  findOne: jest.Mock;
};

type SetupOptions = {
  selected: CanvasSelectionItem[];
  agents?: AgentCanvas[];
};

const setup = ({ selected, agents = [] }: SetupOptions) => {
  const stage: StageMock = { findOne: jest.fn(() => null) };
  const getRegisteredNode = jest.fn();

  const createNode = ({
    id,
    x = 0,
    y = 0,
    overDelete = false,
  }: NodeOptions): NodeMock => ({
    id: jest.fn(() => id),
    x: jest.fn(() => x),
    y: jest.fn(() => y),
    position: jest.fn(),
    getAttr: jest.fn((name: string) =>
      name === "isOverDeleteGroup" ? overDelete : undefined,
    ),
    getStage: () => stage,
  });

  const collections = {
    agentsOnCanvas: agents,
    abilitiesOnCanvas: [],
    textsOnCanvas: [],
    imagesOnCanvas: [],
    toolIconsOnCanvas: [],
  };

  mockUseCanvasActions.mockReturnValue({
    getLatestEntities: () => collections,
    getRegisteredNode,
  } as unknown as ReturnType<typeof useCanvasActions>);
  mockUseCanvasSelectionState.mockReturnValue({
    selectedCanvasItems: selected,
  } as unknown as ReturnType<typeof useCanvasSelectionState>);
  mockUseSettings.mockReturnValue({
    agentsSettings: iconSettings,
    abilitiesSettings: iconSettings,
  } as unknown as ReturnType<typeof useSettings>);

  const deleteItems = jest.fn();
  const moveItems = jest.fn();
  mockUseCanvasItemActions.mockReturnValue({
    deleteItems,
    moveItems,
  } as unknown as ReturnType<typeof useCanvasItemActions>);

  return {
    stage,
    getRegisteredNode,
    createNode,
    deleteItems,
    moveItems,
    collections,
  };
};

const createOutline = () => {
  const layer = { batchDraw: jest.fn() };
  const group = {
    position: jest.fn(),
    getLayer: () => layer,
  };
  return { group, layer };
};

const createDeleteGroup = () => ({ visible: jest.fn() });

const dragEvent = (target: unknown) =>
  ({ target }) as unknown as KonvaEventObject<DragEvent>;

describe("useCanvasSelectionDrag", () => {
  const originalRaf = global.requestAnimationFrame;
  const originalCancelRaf = global.cancelAnimationFrame;
  let nextFrameId = 0;

  beforeEach(() => {
    jest.clearAllMocks();
    nextFrameId = 0;
    global.requestAnimationFrame = jest.fn((callback: FrameRequestCallback) => {
      callback(0);
      return ++nextFrameId;
    }) as unknown as typeof requestAnimationFrame;
    global.cancelAnimationFrame = jest.fn();
    mockIsMobileLayout.mockReturnValue(false);
  });

  afterEach(() => {
    global.requestAnimationFrame = originalRaf;
    global.cancelAnimationFrame = originalCancelRaf;
  });

  it("treats only selected ids in a multi-selection as multi-selected", () => {
    setup({
      selected: [
        { id: "a", type: "agent" },
        { id: "b", type: "agent" },
      ],
    });

    const { result } = renderHook(() => useCanvasSelectionDrag());

    expect(result.current.isMultiSelected("a")).toBe(true);
    expect(result.current.isMultiSelected("b")).toBe(true);
    expect(result.current.isMultiSelected("c")).toBe(false);
  });

  it("is not multi-selected with a single item", () => {
    setup({ selected: [{ id: "a", type: "agent" }] });

    const { result } = renderHook(() => useCanvasSelectionDrag());

    expect(result.current.isMultiSelected("a")).toBe(false);
  });

  it("ignores drag moves for unselected items", () => {
    const { createNode } = setup({
      selected: [{ id: "a", type: "agent" }],
      agents: [createAgent("a")],
    });
    const outline = createOutline();
    const node = createNode({ id: "z", x: 30, y: 40 });
    const { result } = renderHook(() =>
      useCanvasSelectionDrag({ outlineGroupRef: { current: outline.group as unknown as Konva.Group } }),
    );

    act(() => {
      result.current.handleDragMove(dragEvent(node));
    });

    expect(outline.group.position).not.toHaveBeenCalled();
  });

  it("moves the outline for a single selected item", () => {
    const { createNode } = setup({
      selected: [{ id: "a", type: "agent" }],
      agents: [createAgent("a", { x: 10, y: 20 })],
    });
    const outline = createOutline();
    const node = createNode({ id: "a", x: 30, y: 40 });
    const { result } = renderHook(() =>
      useCanvasSelectionDrag({ outlineGroupRef: { current: outline.group as unknown as Konva.Group } }),
    );

    act(() => {
      result.current.handleDragMove(dragEvent(node));
    });

    expect(outline.group.position).toHaveBeenCalledWith({ x: 20, y: 20 });
    expect(outline.layer.batchDraw).toHaveBeenCalled();
  });

  it("moves sibling nodes and syncs attachments for a multi-selection", () => {
    const agents = [
      createAgent("a", { x: 0, y: 0 }),
      createAgent("b", { x: 100, y: 0 }),
    ];
    const { createNode, getRegisteredNode } = setup({
      selected: [
        { id: "a", type: "agent" },
        { id: "b", type: "agent" },
      ],
      agents,
    });
    const outline = createOutline();
    const nodeA = createNode({ id: "a", x: 20, y: 10 });
    const nodeB = createNode({ id: "b", x: 120, y: 10 });
    getRegisteredNode.mockImplementation((id: string) =>
      id === "a" ? nodeA : id === "b" ? nodeB : undefined,
    );
    const { result } = renderHook(() =>
      useCanvasSelectionDrag({ outlineGroupRef: { current: outline.group as unknown as Konva.Group } }),
    );

    act(() => {
      result.current.handleDragMove(dragEvent(nodeA));
    });

    expect(nodeB.position).toHaveBeenCalledWith({ x: 120, y: 10 });
    expect(outline.group.position).toHaveBeenCalledWith({ x: 20, y: 10 });
    expect(mockSyncVisionCones).toHaveBeenCalledTimes(2);
    expect(mockSyncToolIcons).toHaveBeenCalledTimes(2);
    expect(mockSyncVisionCones).toHaveBeenCalledWith(
      expect.objectContaining({ hostId: "a", hostNode: nodeA }),
    );
    expect(mockSyncVisionCones).toHaveBeenCalledWith(
      expect.objectContaining({ hostId: "b", hostNode: nodeB }),
    );
  });

  it("falls back to the stage lookup when no node is registered", () => {
    const agents = [
      createAgent("a", { x: 0, y: 0 }),
      createAgent("b", { x: 100, y: 0 }),
    ];
    const { createNode, stage } = setup({
      selected: [
        { id: "a", type: "agent" },
        { id: "b", type: "agent" },
      ],
      agents,
    });
    const outline = createOutline();
    const nodeA = createNode({ id: "a", x: 20, y: 10 });
    const nodeB = createNode({ id: "b", x: 120, y: 10 });
    stage.findOne.mockImplementation((selector: string) =>
      selector === "#a" ? nodeA : selector === "#b" ? nodeB : null,
    );
    const { result } = renderHook(() =>
      useCanvasSelectionDrag({ outlineGroupRef: { current: outline.group as unknown as Konva.Group } }),
    );

    act(() => {
      result.current.handleDragMove(dragEvent(nodeA));
    });

    expect(stage.findOne).toHaveBeenCalledWith("#a");
    expect(stage.findOne).toHaveBeenCalledWith("#b");
    expect(nodeB.position).toHaveBeenCalledWith({ x: 120, y: 10 });
  });

  it("returns false and resets the outline for a single-item drag end", () => {
    const { createNode, deleteItems, moveItems } = setup({
      selected: [{ id: "a", type: "agent" }],
      agents: [createAgent("a")],
    });
    const outline = createOutline();
    const deleteGroup = createDeleteGroup();
    const node = createNode({ id: "a" });
    const { result } = renderHook(() =>
      useCanvasSelectionDrag({
        outlineGroupRef: { current: outline.group as unknown as Konva.Group },
        deleteGroupRef: { current: deleteGroup as unknown as Konva.Group },
      }),
    );

    let handled = false;
    act(() => {
      handled = result.current.handleDragEnd(dragEvent(node));
    });

    expect(handled).toBe(false);
    expect(outline.group.position).toHaveBeenCalledWith({ x: 0, y: 0 });
    expect(deleteGroup.visible).toHaveBeenCalledWith(true);
    expect(deleteItems).not.toHaveBeenCalled();
    expect(moveItems).not.toHaveBeenCalled();
  });

  it("returns false for an unselected item drag end", () => {
    const { createNode } = setup({
      selected: [{ id: "a", type: "agent" }],
      agents: [createAgent("a")],
    });
    const outline = createOutline();
    const node = createNode({ id: "z" });
    const { result } = renderHook(() =>
      useCanvasSelectionDrag({ outlineGroupRef: { current: outline.group as unknown as Konva.Group } }),
    );

    let handled = true;
    act(() => {
      handled = result.current.handleDragEnd(dragEvent(node));
    });

    expect(handled).toBe(false);
    expect(outline.group.position).not.toHaveBeenCalled();
  });

  it("commits positions for every selected item on drag end", () => {
    const agents = [
      createAgent("a", { x: 0, y: 0 }),
      createAgent("b", { x: 100, y: 0 }),
    ];
    const { createNode, getRegisteredNode, deleteItems, moveItems } = setup({
      selected: [
        { id: "a", type: "agent" },
        { id: "b", type: "agent" },
      ],
      agents,
    });
    const outline = createOutline();
    const deleteGroup = createDeleteGroup();
    const nodeA = createNode({ id: "a", x: 20, y: 10 });
    const nodeB = createNode({ id: "b", x: 120, y: 10 });
    getRegisteredNode.mockImplementation((id: string) =>
      id === "a" ? nodeA : id === "b" ? nodeB : undefined,
    );
    const { result } = renderHook(() =>
      useCanvasSelectionDrag({
        outlineGroupRef: { current: outline.group as unknown as Konva.Group },
        deleteGroupRef: { current: deleteGroup as unknown as Konva.Group },
      }),
    );

    let handled = false;
    act(() => {
      handled = result.current.handleDragEnd(dragEvent(nodeA));
    });

    expect(handled).toBe(true);
    expect(moveItems).toHaveBeenCalledTimes(1);
    const moves = moveItems.mock.calls[0][0] as Array<{
      entry: { type: string; item: AgentCanvas };
      x: number;
      y: number;
    }>;
    expect(moves).toHaveLength(2);
    expect(moves[0]).toMatchObject({
      entry: { type: "agent", item: agents[0] },
      x: 20,
      y: 10,
    });
    expect(moves[1]).toMatchObject({
      entry: { type: "agent", item: agents[1] },
      x: 120,
      y: 10,
    });
    expect(deleteItems).not.toHaveBeenCalled();
    expect(outline.group.position).toHaveBeenCalledWith({ x: 0, y: 0 });
    expect(deleteGroup.visible).toHaveBeenCalledWith(true);
  });

  it("deletes the selection when dropped on the delete zone", () => {
    const agents = [
      createAgent("a", { x: 0, y: 0 }),
      createAgent("b", { x: 100, y: 0 }),
    ];
    const { createNode, getRegisteredNode, deleteItems, moveItems } = setup({
      selected: [
        { id: "a", type: "agent" },
        { id: "b", type: "agent" },
      ],
      agents,
    });
    const nodeA = createNode({ id: "a", overDelete: true });
    const nodeB = createNode({ id: "b" });
    getRegisteredNode.mockImplementation((id: string) =>
      id === "a" ? nodeA : id === "b" ? nodeB : undefined,
    );
    const { result } = renderHook(() => useCanvasSelectionDrag());

    let handled = false;
    act(() => {
      handled = result.current.handleDragEnd(dragEvent(nodeA));
    });

    expect(handled).toBe(true);
    expect(deleteItems).toHaveBeenCalledWith([
      { id: "a", type: "agent" },
      { id: "b", type: "agent" },
    ]);
    expect(moveItems).not.toHaveBeenCalled();
  });

  it("skips selected items that no longer exist", () => {
    const agents = [createAgent("a", { x: 0, y: 0 })];
    const { createNode, getRegisteredNode, moveItems } = setup({
      selected: [
        { id: "a", type: "agent" },
        { id: "missing", type: "agent" },
      ],
      agents,
    });
    const nodeA = createNode({ id: "a", x: 5, y: 5 });
    getRegisteredNode.mockReturnValue(nodeA);
    const { result } = renderHook(() => useCanvasSelectionDrag());

    act(() => {
      result.current.handleDragEnd(dragEvent(nodeA));
    });

    expect(moveItems).toHaveBeenCalledTimes(1);
    expect(moveItems.mock.calls[0][0]).toHaveLength(1);
  });

  it("hides the delete zone on mobile after a drag", () => {
    mockIsMobileLayout.mockReturnValue(true);
    const { createNode } = setup({
      selected: [{ id: "a", type: "agent" }],
      agents: [createAgent("a")],
    });
    const deleteGroup = createDeleteGroup();
    const node = createNode({ id: "a" });
    const { result } = renderHook(() =>
      useCanvasSelectionDrag({
        deleteGroupRef: { current: deleteGroup as unknown as Konva.Group },
      }),
    );

    act(() => {
      result.current.handleDragEnd(dragEvent(node));
    });

    expect(deleteGroup.visible).toHaveBeenCalledWith(false);
  });
});
