import {
  collectCanvasRemovals,
  hasCanvasEntityRemovals,
  isCanvasItemRemoved,
  removeCanvasItemsById,
  type CanvasRemovalPlan,
} from "@/lib/canvas-removal";
import type { CanvasItemCollections } from "@/lib/canvas-selection";
import type {
  AbilityCanvas,
  AgentCanvas,
  ConnectingLine,
  ImageCanvas,
  TextCanvas,
  ToolIconCanvas,
} from "@/lib/types";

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

const createAbility = (
  id: string,
  overrides: Partial<AbilityCanvas> = {},
): AbilityCanvas => ({
  id,
  name: "Vision Cone 60",
  action: "vision_cone_60",
  isAlly: true,
  x: 0,
  y: 0,
  ...overrides,
});

const createToolIcon = (
  id: string,
  overrides: Partial<ToolIconCanvas> = {},
): ToolIconCanvas => ({
  id,
  name: "spike",
  x: 0,
  y: 0,
  width: 24,
  height: 24,
  ...overrides,
});

const createText = (id: string): TextCanvas => ({
  id,
  text: "Rotate",
  x: 0,
  y: 0,
  width: 120,
  height: 30,
});

const createImage = (id: string): ImageCanvas => ({
  id,
  src: "/image.png",
  x: 0,
  y: 0,
  width: 100,
  height: 100,
});

const createLine = (
  id: string,
  fromId: string,
  toId: string,
): ConnectingLine => ({
  id,
  fromId,
  toId,
  strokeColor: "#42EEC7",
  strokeWidth: 2,
});

const emptyCollections = (): CanvasItemCollections => ({
  agentsOnCanvas: [],
  abilitiesOnCanvas: [],
  textsOnCanvas: [],
  imagesOnCanvas: [],
  toolIconsOnCanvas: [],
});

const emptyPlan = (): CanvasRemovalPlan => ({
  agentIds: new Set(),
  abilityIds: new Set(),
  textIds: new Set(),
  imageIds: new Set(),
  toolIconIds: new Set(),
  lineIds: new Set(),
});

describe("collectCanvasRemovals", () => {
  it("returns an empty plan when there is nothing to delete", () => {
    const removals = collectCanvasRemovals({
      targets: [],
      collections: emptyCollections(),
      connectingLines: [],
    });

    expect(removals).toEqual(emptyPlan());
    expect(hasCanvasEntityRemovals(removals)).toBe(false);
  });

  it("ignores targets that no longer exist", () => {
    const removals = collectCanvasRemovals({
      targets: [{ id: "missing", type: "agent" }],
      collections: emptyCollections(),
      connectingLines: [],
    });

    expect(removals).toEqual(emptyPlan());
  });

  it("cascades an agent to attached items and the connected line", () => {
    const collections: CanvasItemCollections = {
      agentsOnCanvas: [createAgent("agent-a"), createAgent("agent-b")],
      abilitiesOnCanvas: [
        createAbility("cone-a", { attachedToId: "agent-a" }),
        createAbility("cone-b", { attachedToId: "agent-b" }),
      ],
      textsOnCanvas: [],
      imagesOnCanvas: [],
      toolIconsOnCanvas: [
        createToolIcon("tool-a", { attachedToId: "agent-a" }),
        createToolIcon("tool-b", { attachedToId: "agent-b" }),
      ],
    };

    const removals = collectCanvasRemovals({
      targets: [{ id: "agent-a", type: "agent" }],
      collections,
      connectingLines: [createLine("line-1", "agent-a", "agent-b")],
    });

    expect(removals.agentIds).toEqual(new Set(["agent-a", "agent-b"]));
    expect(removals.abilityIds).toEqual(new Set(["cone-a", "cone-b"]));
    expect(removals.toolIconIds).toEqual(new Set(["tool-a", "tool-b"]));
    expect(removals.lineIds).toEqual(new Set(["line-1"]));
  });

  it("cascades an attached vision cone up to its host", () => {
    const collections: CanvasItemCollections = {
      agentsOnCanvas: [createAgent("agent-a")],
      abilitiesOnCanvas: [
        createAbility("cone-a", { attachedToId: "agent-a" }),
      ],
      textsOnCanvas: [],
      imagesOnCanvas: [],
      toolIconsOnCanvas: [],
    };

    const removals = collectCanvasRemovals({
      targets: [{ id: "cone-a", type: "ability" }],
      collections,
      connectingLines: [],
    });

    expect(removals.agentIds).toEqual(new Set(["agent-a"]));
    expect(removals.abilityIds).toEqual(new Set(["cone-a"]));
  });

  it("removes vision cones attached to a tool icon", () => {
    const collections: CanvasItemCollections = {
      agentsOnCanvas: [createAgent("agent-a")],
      abilitiesOnCanvas: [
        createAbility("cone-a", { attachedToId: "tool-a" }),
      ],
      textsOnCanvas: [],
      imagesOnCanvas: [],
      toolIconsOnCanvas: [createToolIcon("tool-a")],
    };

    const removals = collectCanvasRemovals({
      targets: [{ id: "tool-a", type: "tool" }],
      collections,
      connectingLines: [],
    });

    expect(removals.agentIds.size).toBe(0);
    expect(removals.toolIconIds).toEqual(new Set(["tool-a"]));
    expect(removals.abilityIds).toEqual(new Set(["cone-a"]));
  });

  it("removes standalone texts and images", () => {
    const collections: CanvasItemCollections = {
      ...emptyCollections(),
      textsOnCanvas: [createText("text-1")],
      imagesOnCanvas: [createImage("image-1")],
    };

    const removals = collectCanvasRemovals({
      targets: [
        { id: "text-1", type: "text" },
        { id: "image-1", type: "image" },
      ],
      collections,
      connectingLines: [],
    });

    expect(removals.textIds).toEqual(new Set(["text-1"]));
    expect(removals.imageIds).toEqual(new Set(["image-1"]));
  });

  it("deduplicates repeated targets and connected endpoints", () => {
    const collections: CanvasItemCollections = {
      agentsOnCanvas: [createAgent("agent-a"), createAgent("agent-b")],
      abilitiesOnCanvas: [
        createAbility("cone-a", { attachedToId: "agent-a" }),
      ],
      textsOnCanvas: [],
      imagesOnCanvas: [],
      toolIconsOnCanvas: [],
    };

    const removals = collectCanvasRemovals({
      targets: [
        { id: "agent-a", type: "agent" },
        { id: "agent-a", type: "agent" },
        { id: "cone-a", type: "ability" },
      ],
      collections,
      connectingLines: [createLine("line-1", "agent-a", "agent-b")],
    });

    expect(removals.agentIds).toEqual(new Set(["agent-a", "agent-b"]));
    expect(removals.abilityIds).toEqual(new Set(["cone-a"]));
    expect(removals.lineIds).toEqual(new Set(["line-1"]));
  });
});

describe("removal plan helpers", () => {
  it("treats line-only removals as not needing an entity update", () => {
    const removals = emptyPlan();
    removals.lineIds.add("line-1");

    expect(hasCanvasEntityRemovals(removals)).toBe(false);

    removals.agentIds.add("agent-1");
    expect(hasCanvasEntityRemovals(removals)).toBe(true);
  });

  it("checks entity ids but ignores line ids", () => {
    const removals = emptyPlan();
    removals.agentIds.add("agent-1");
    removals.lineIds.add("line-1");

    expect(isCanvasItemRemoved(removals, "agent-1")).toBe(true);
    expect(isCanvasItemRemoved(removals, "line-1")).toBe(false);
    expect(isCanvasItemRemoved(removals, "missing")).toBe(false);
  });

  it("filters a collection and notifies each removed id once", () => {
    const setItems = jest.fn(
      (updater: (previous: { id: string }[]) => { id: string }[]) => {
        setItems.result = updater([{ id: "a" }, { id: "b" }, { id: "c" }]);
      },
    ) as jest.Mock & { result?: { id: string }[] };
    const notifyRemoved = jest.fn();

    removeCanvasItemsById(
      new Set(["a", "c"]),
      setItems,
      notifyRemoved,
    );

    expect(setItems.result).toEqual([{ id: "b" }]);
    expect(notifyRemoved.mock.calls).toEqual([["a"], ["c"]]);
  });

  it("does nothing when the removal set is empty", () => {
    const setItems = jest.fn();
    const notifyRemoved = jest.fn();

    removeCanvasItemsById(new Set(), setItems, notifyRemoved);

    expect(setItems).not.toHaveBeenCalled();
    expect(notifyRemoved).not.toHaveBeenCalled();
  });
});
