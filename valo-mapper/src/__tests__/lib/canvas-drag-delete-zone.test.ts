import type Konva from "konva";
import {
  handleDragEnd,
  handleDragMove,
  handleMouseOutDefaultCursor,
  handleMouseOverGrabCursor,
  handleMouseOverPointerCursor,
} from "@/lib/konva-drag";

const mockIsMobileLayout = jest.fn(() => true);

jest.mock("@/lib/mobile-layout", () => ({
  isMobileLayout: () => mockIsMobileLayout(),
}));

const createDeleteGroup = () =>
  ({
    x: () => 0,
    y: () => 0,
    width: () => 100,
    height: () => 100,
    scaleX: () => 1,
    scaleY: () => 1,
    opacity: jest.fn(),
    visible: jest.fn(),
  }) as unknown as Konva.Group;

const createDraggedNode = () =>
  ({
    x: () => 20,
    y: () => 20,
    width: () => 10,
    height: () => 10,
    getAttr: () => false,
    setAttr: jest.fn(),
    getStage: () => ({ container: () => ({ style: {} }) }),
  }) as unknown as Konva.Node;

describe("canvas drag delete zone", () => {
  beforeEach(() => {
    mockIsMobileLayout.mockReturnValue(true);
  });

  it("shows the delete zone while dragging an item", () => {
    const deleteGroup = createDeleteGroup();

    handleDragMove(
      { target: createDraggedNode() } as never,
      { current: deleteGroup },
    );

    expect(deleteGroup.visible).toHaveBeenCalledWith(true);
  });

  it("hides the delete zone when a drag ends on mobile", () => {
    const deleteGroup = createDeleteGroup();

    handleDragEnd(
      { target: createDraggedNode() } as never,
      { id: "agent-1" } as never,
      jest.fn(),
      { current: deleteGroup },
    );

    expect(deleteGroup.visible).toHaveBeenCalledWith(false);
  });

  it("keeps the delete zone visible when a drag ends on desktop", () => {
    mockIsMobileLayout.mockReturnValue(false);

    const deleteGroup = createDeleteGroup();

    handleDragEnd(
      { target: createDraggedNode() } as never,
      { id: "agent-1" } as never,
      jest.fn(),
      { current: deleteGroup },
    );

    expect(deleteGroup.visible).toHaveBeenCalledWith(true);
  });

  it("marks a dragged node as over the delete zone", () => {
    const deleteGroup = createDeleteGroup();
    const group = {
      x: () => 20,
      y: () => 20,
      width: () => 10,
      height: () => 10,
      setAttr: jest.fn(),
    };
    const nodeRef = { width: () => 10, height: () => 10 } as Konva.Node;

    handleDragMove(
      { target: group } as never,
      { current: deleteGroup },
      nodeRef,
    );

    expect(deleteGroup.opacity).toHaveBeenCalledWith(0.8);
    expect(group.setAttr).toHaveBeenCalledWith("isOverDeleteGroup", true);
  });

  it("marks a dragged node outside the delete zone", () => {
    const deleteGroup = createDeleteGroup();
    const group = {
      x: () => 200,
      y: () => 200,
      width: () => 10,
      height: () => 10,
      setAttr: jest.fn(),
    };
    const nodeRef = { width: () => 10, height: () => 10 } as Konva.Node;

    handleDragMove(
      { target: group } as never,
      { current: deleteGroup },
      nodeRef,
    );

    expect(deleteGroup.opacity).toHaveBeenCalledWith(0.5);
    expect(group.setAttr).toHaveBeenCalledWith("isOverDeleteGroup", false);
  });

  it("uses the node center when no measurement node is provided", () => {
    const deleteGroup = createDeleteGroup();
    const group = {
      x: () => 95,
      y: () => 0,
      width: () => 10,
      height: () => 10,
      setAttr: jest.fn(),
    };

    handleDragMove({ target: group } as never, { current: deleteGroup });

    expect(group.setAttr).toHaveBeenCalledWith("isOverDeleteGroup", true);
  });

  it("does nothing when there is no delete zone", () => {
    const group = {
      x: () => 20,
      y: () => 20,
      width: () => 10,
      height: () => 10,
      setAttr: jest.fn(),
    };

    handleDragMove({ target: group } as never, undefined);

    expect(group.setAttr).not.toHaveBeenCalled();
  });

  it("removes a dropped item and its connected line", () => {
    const node = createDraggedNode() as unknown as {
      getAttr: () => boolean;
    };
    node.getAttr = () => true;
    const icon = { id: "agent-1", x: 0, y: 0 } as never;
    const otherIcon = { id: "agent-2", x: 0, y: 0 } as never;
    const connectingLines = [
      { id: "line-1", fromId: "agent-1", toId: "agent-2" },
    ] as never;
    const setIconsOnCanvas = jest.fn();
    const setConnectingLines = jest.fn();
    const onDeleteConnected = jest.fn();
    const onItemRemoved = jest.fn();
    const onItemMoved = jest.fn();
    const onDelete = jest.fn();

    handleDragEnd(
      { target: node } as never,
      icon,
      setIconsOnCanvas,
      undefined,
      connectingLines,
      setConnectingLines,
      onDeleteConnected,
      onItemRemoved,
      onItemMoved,
      onDelete,
    );

    expect(onDeleteConnected).toHaveBeenCalledWith("agent-2");
    expect(onDelete).toHaveBeenCalledWith(icon);
    expect(onItemRemoved).toHaveBeenCalledWith("agent-1");
    expect(onItemMoved).not.toHaveBeenCalled();

    const updateLines = setConnectingLines.mock.calls[0][0];
    expect(updateLines(connectingLines)).toEqual([]);

    const updateIcons = setIconsOnCanvas.mock.calls[0][0];
    expect(updateIcons([icon, otherIcon])).toEqual([otherIcon]);
  });

  it("moves an item to the end of the draw order after a drag", () => {
    const node = createDraggedNode() as unknown as {
      x: () => number;
      y: () => number;
    };
    node.x = () => 50;
    node.y = () => 60;
    const icon = { id: "agent-1", x: 0, y: 0 } as never;
    const otherIcon = { id: "agent-2", x: 0, y: 0 } as never;
    const setIconsOnCanvas = jest.fn();
    const onItemMoved = jest.fn();

    handleDragEnd(
      { target: node } as never,
      icon,
      setIconsOnCanvas,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      onItemMoved,
    );

    const updateIcons = setIconsOnCanvas.mock.calls[0][0];
    expect(updateIcons([icon, otherIcon])).toEqual([
      otherIcon,
      { id: "agent-1", x: 50, y: 60 },
    ]);
    expect(onItemMoved).toHaveBeenCalledWith({ id: "agent-1", x: 50, y: 60 });
  });

  it("leaves the list unchanged when the dragged item is missing", () => {
    const node = createDraggedNode();
    const setIconsOnCanvas = jest.fn();

    handleDragEnd(
      { target: node } as never,
      { id: "missing", x: 0, y: 0 } as never,
      setIconsOnCanvas,
    );

    const updateIcons = setIconsOnCanvas.mock.calls[0][0];
    const icons = [{ id: "agent-2", x: 0, y: 0 }];
    expect(updateIcons(icons)).toBe(icons);
  });
});

describe("canvas drag cursors", () => {
  const createEvent = (cursor: string) => {
    const style: { cursor: string } = { cursor };
    return {
      event: {
        target: {
          getStage: () => ({ container: () => ({ style }) }),
        },
      } as never,
      style,
    };
  };

  it("sets a grab cursor on hover", () => {
    const { event, style } = createEvent("default");

    handleMouseOverGrabCursor(event);

    expect(style.cursor).toBe("grab");
  });

  it("sets a pointer cursor on hover", () => {
    const { event, style } = createEvent("default");

    handleMouseOverPointerCursor(event);

    expect(style.cursor).toBe("pointer");
  });

  it("restores the default cursor on mouse out", () => {
    const { event, style } = createEvent("grab");

    handleMouseOutDefaultCursor(event);

    expect(style.cursor).toBe("default");
  });
});
