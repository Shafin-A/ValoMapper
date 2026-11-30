import { act, renderHook } from "@testing-library/react";
import {
  useCanvasActions,
  useCanvasEntityActions,
  useCanvasSelectionState,
} from "@/contexts/canvas-context";
import { useSettings } from "@/contexts/settings-context";
import { useCanvasItemActions } from "@/hooks/canvas/use-canvas-item-actions";
import { useCollaborativeCanvas } from "@/hooks/use-collaborative-canvas";
import type {
  AbilityCanvas,
  AgentCanvas,
  CanvasSelectionItem,
  ConnectingLine,
  ImageCanvas,
  TextCanvas,
  ToolIconCanvas,
} from "@/lib/types";

jest.mock("@/contexts/canvas-context", () => ({
  useCanvasActions: jest.fn(),
  useCanvasEntityActions: jest.fn(),
  useCanvasSelectionState: jest.fn(),
}));

jest.mock("@/contexts/settings-context", () => ({
  useSettings: jest.fn(),
}));

jest.mock("@/hooks/use-collaborative-canvas", () => ({
  useCollaborativeCanvas: jest.fn(),
}));

const mockUseCanvasActions = jest.mocked(useCanvasActions);
const mockUseCanvasEntityActions = jest.mocked(useCanvasEntityActions);
const mockUseCanvasSelectionState = jest.mocked(useCanvasSelectionState);
const mockUseSettings = jest.mocked(useSettings);
const mockUseCollaborativeCanvas = jest.mocked(useCollaborativeCanvas);

const iconSettings = {
  scale: 100,
  borderOpacity: 0.5,
  borderWidth: 2,
  radius: 4,
  allyColor: "#42EEC7",
  enemyColor: "#FF4655",
};

type CanvasState = {
  agentsOnCanvas: AgentCanvas[];
  abilitiesOnCanvas: AbilityCanvas[];
  textsOnCanvas: TextCanvas[];
  imagesOnCanvas: ImageCanvas[];
  toolIconsOnCanvas: ToolIconCanvas[];
  connectingLines: ConnectingLine[];
  selectedCanvasItems: CanvasSelectionItem[];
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
  overrides: Partial<ConnectingLine> = {},
): ConnectingLine => ({
  id,
  fromId: "from",
  toId: "to",
  strokeColor: "#42EEC7",
  strokeWidth: 2,
  ...overrides,
});

const resolveSetter = <T,>(
  value: T | ((previous: T) => T),
  previous: T,
): T =>
  typeof value === "function"
    ? (value as (current: T) => T)(previous)
    : value;

const setup = (overrides: Partial<CanvasState> = {}) => {
  const state: CanvasState = {
    agentsOnCanvas: [],
    abilitiesOnCanvas: [],
    textsOnCanvas: [],
    imagesOnCanvas: [],
    toolIconsOnCanvas: [],
    connectingLines: [],
    selectedCanvasItems: [],
    ...overrides,
  };

  const setAgentsOnCanvas = jest.fn(
    (value: AgentCanvas[] | ((previous: AgentCanvas[]) => AgentCanvas[])) => {
      state.agentsOnCanvas = resolveSetter(value, state.agentsOnCanvas);
    },
  );
  const setAbilitiesOnCanvas = jest.fn(
    (
      value:
        | AbilityCanvas[]
        | ((previous: AbilityCanvas[]) => AbilityCanvas[]),
    ) => {
      state.abilitiesOnCanvas = resolveSetter(value, state.abilitiesOnCanvas);
    },
  );
  const setTextsOnCanvas = jest.fn(
    (value: TextCanvas[] | ((previous: TextCanvas[]) => TextCanvas[])) => {
      state.textsOnCanvas = resolveSetter(value, state.textsOnCanvas);
    },
  );
  const setImagesOnCanvas = jest.fn(
    (value: ImageCanvas[] | ((previous: ImageCanvas[]) => ImageCanvas[])) => {
      state.imagesOnCanvas = resolveSetter(value, state.imagesOnCanvas);
    },
  );
  const setToolIconsOnCanvas = jest.fn(
    (
      value:
        | ToolIconCanvas[]
        | ((previous: ToolIconCanvas[]) => ToolIconCanvas[]),
    ) => {
      state.toolIconsOnCanvas = resolveSetter(value, state.toolIconsOnCanvas);
    },
  );
  const setConnectingLines = jest.fn(
    (
      value:
        | ConnectingLine[]
        | ((previous: ConnectingLine[]) => ConnectingLine[]),
    ) => {
      state.connectingLines = resolveSetter(value, state.connectingLines);
    },
  );
  const setSelectedCanvasItems = jest.fn(
    (
      value:
        | CanvasSelectionItem[]
        | ((previous: CanvasSelectionItem[]) => CanvasSelectionItem[]),
    ) => {
      state.selectedCanvasItems = resolveSetter(
        value,
        state.selectedCanvasItems,
      );
    },
  );

  const notifiers = {
    notifyAgentMoved: jest.fn(),
    notifyAgentRemoved: jest.fn(),
    notifyAbilityMoved: jest.fn(),
    notifyAbilityRemoved: jest.fn(),
    notifyTextUpdated: jest.fn(),
    notifyTextRemoved: jest.fn(),
    notifyImageMoved: jest.fn(),
    notifyImageRemoved: jest.fn(),
    notifyToolIconMoved: jest.fn(),
    notifyToolIconRemoved: jest.fn(),
    notifyConnLineRemoved: jest.fn(),
  };

  mockUseCanvasActions.mockReturnValue({
    getLatestEntities: () => ({
      agentsOnCanvas: state.agentsOnCanvas,
      abilitiesOnCanvas: state.abilitiesOnCanvas,
      textsOnCanvas: state.textsOnCanvas,
      imagesOnCanvas: state.imagesOnCanvas,
      toolIconsOnCanvas: state.toolIconsOnCanvas,
      connectingLines: state.connectingLines,
    }),
  } as unknown as ReturnType<typeof useCanvasActions>);

  mockUseCanvasEntityActions.mockReturnValue({
    setAgentsOnCanvas,
    setAbilitiesOnCanvas,
    setTextsOnCanvas,
    setImagesOnCanvas,
    setToolIconsOnCanvas,
    setConnectingLines,
  } as unknown as ReturnType<typeof useCanvasEntityActions>);

  mockUseCanvasSelectionState.mockReturnValue({
    setSelectedCanvasItems,
  } as unknown as ReturnType<typeof useCanvasSelectionState>);

  mockUseSettings.mockReturnValue({
    agentsSettings: iconSettings,
    abilitiesSettings: iconSettings,
  } as unknown as ReturnType<typeof useSettings>);

  mockUseCollaborativeCanvas.mockReturnValue(
    notifiers as unknown as ReturnType<typeof useCollaborativeCanvas>,
  );

  const { result } = renderHook(() => useCanvasItemActions());

  return {
    result,
    state,
    setters: {
      setAgentsOnCanvas,
      setAbilitiesOnCanvas,
      setTextsOnCanvas,
      setImagesOnCanvas,
      setToolIconsOnCanvas,
      setConnectingLines,
      setSelectedCanvasItems,
    },
    notifiers,
  };
};

describe("useCanvasItemActions", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("deleteItems", () => {
    it("removes an agent with its attached items and connected line", () => {
      const { result, state, notifiers } = setup({
        agentsOnCanvas: [
          createAgent("agent-a", { x: 0, y: 0 }),
          createAgent("agent-b", { x: 500, y: 500 }),
        ],
        abilitiesOnCanvas: [
          createAbility("cone-a", { attachedToId: "agent-a" }),
          createAbility("cone-b", { attachedToId: "agent-b" }),
        ],
        toolIconsOnCanvas: [
          createToolIcon("tool-a", { attachedToId: "agent-a" }),
          createToolIcon("tool-b", { attachedToId: "agent-b" }),
        ],
        connectingLines: [
          createLine("line-1", {
            fromId: "agent-a",
            toId: "agent-b",
          }),
        ],
        selectedCanvasItems: [
          { id: "agent-a", type: "agent" },
          { id: "cone-a", type: "ability" },
          { id: "tool-a", type: "tool" },
        ],
      });

      act(() => {
        result.current.deleteItems([{ id: "agent-a", type: "agent" }]);
      });

      // The connected line cascades deletion to the other endpoint.
      expect(state.agentsOnCanvas).toEqual([]);
      expect(state.abilitiesOnCanvas).toEqual([]);
      expect(state.toolIconsOnCanvas).toEqual([]);
      expect(state.connectingLines).toEqual([]);
      expect(state.selectedCanvasItems).toEqual([]);

      expect(notifiers.notifyAgentRemoved).toHaveBeenCalledWith("agent-a");
      expect(notifiers.notifyAgentRemoved).toHaveBeenCalledWith("agent-b");
      expect(notifiers.notifyAbilityRemoved).toHaveBeenCalledWith("cone-a");
      expect(notifiers.notifyAbilityRemoved).toHaveBeenCalledWith("cone-b");
      expect(notifiers.notifyToolIconRemoved).toHaveBeenCalledWith("tool-a");
      expect(notifiers.notifyToolIconRemoved).toHaveBeenCalledWith("tool-b");
      expect(notifiers.notifyConnLineRemoved).toHaveBeenCalledWith("line-1");
    });

    it("removes the host when an attached vision cone is deleted", () => {
      const { result, state, notifiers } = setup({
        agentsOnCanvas: [
          createAgent("agent-a"),
          createAgent("agent-b", { x: 500, y: 500 }),
        ],
        abilitiesOnCanvas: [
          createAbility("cone-a", { attachedToId: "agent-a" }),
        ],
        toolIconsOnCanvas: [
          createToolIcon("tool-a", { attachedToId: "agent-a" }),
        ],
        connectingLines: [
          createLine("line-1", {
            fromId: "agent-a",
            toId: "agent-b",
          }),
        ],
      });

      act(() => {
        result.current.deleteItems([{ id: "cone-a", type: "ability" }]);
      });

      expect(state.agentsOnCanvas).toEqual([]);
      expect(state.abilitiesOnCanvas).toEqual([]);
      expect(state.toolIconsOnCanvas).toEqual([]);
      expect(state.connectingLines).toEqual([]);

      expect(notifiers.notifyAbilityRemoved).toHaveBeenCalledWith("cone-a");
      expect(notifiers.notifyAgentRemoved).toHaveBeenCalledWith("agent-a");
      expect(notifiers.notifyAgentRemoved).toHaveBeenCalledWith("agent-b");
      expect(notifiers.notifyToolIconRemoved).toHaveBeenCalledWith("tool-a");
      expect(notifiers.notifyConnLineRemoved).toHaveBeenCalledWith("line-1");
    });

    it("removes vision cones attached to a deleted tool icon", () => {
      const { result, state, notifiers } = setup({
        agentsOnCanvas: [createAgent("agent-a")],
        abilitiesOnCanvas: [
          createAbility("cone-a", { attachedToId: "tool-a" }),
        ],
        toolIconsOnCanvas: [
          createToolIcon("tool-a", { attachedToId: "agent-a" }),
        ],
      });

      act(() => {
        result.current.deleteItems([{ id: "tool-a", type: "tool" }]);
      });

      expect(state.agentsOnCanvas).toHaveLength(1);
      expect(state.toolIconsOnCanvas).toEqual([]);
      expect(state.abilitiesOnCanvas).toEqual([]);
      expect(notifiers.notifyToolIconRemoved).toHaveBeenCalledWith("tool-a");
      expect(notifiers.notifyAbilityRemoved).toHaveBeenCalledWith("cone-a");
    });

    it("removes standalone texts and images", () => {
      const { result, state, notifiers } = setup({
        textsOnCanvas: [createText("text-1")],
        imagesOnCanvas: [createImage("image-1")],
      });

      act(() => {
        result.current.deleteItems([
          { id: "text-1", type: "text" },
          { id: "image-1", type: "image" },
        ]);
      });

      expect(state.textsOnCanvas).toEqual([]);
      expect(state.imagesOnCanvas).toEqual([]);
      expect(notifiers.notifyTextRemoved).toHaveBeenCalledWith("text-1");
      expect(notifiers.notifyImageRemoved).toHaveBeenCalledWith("image-1");
    });

    it("does nothing when the target does not exist", () => {
      const { result, setters, notifiers } = setup();

      act(() => {
        result.current.deleteItems([{ id: "missing", type: "agent" }]);
      });

      expect(setters.setAgentsOnCanvas).not.toHaveBeenCalled();
      expect(setters.setAbilitiesOnCanvas).not.toHaveBeenCalled();
      expect(setters.setToolIconsOnCanvas).not.toHaveBeenCalled();
      expect(setters.setConnectingLines).not.toHaveBeenCalled();
      expect(setters.setSelectedCanvasItems).not.toHaveBeenCalled();
      expect(notifiers.notifyAgentRemoved).not.toHaveBeenCalled();
    });
  });

  describe("moveItems", () => {
    it("moves each entity type and only notifies moved items", () => {
      const { result, state, notifiers } = setup({
        agentsOnCanvas: [
          createAgent("agent-1"),
          createAgent("agent-2", { x: 400, y: 400 }),
        ],
        abilitiesOnCanvas: [
          createAbility("ability-1", {
            action: "astra_stun",
            name: "Nova Pulse",
          }),
        ],
        textsOnCanvas: [createText("text-1")],
        imagesOnCanvas: [createImage("image-1")],
        toolIconsOnCanvas: [createToolIcon("tool-1")],
      });

      act(() => {
        result.current.moveItems([
          {
            entry: { type: "agent", item: state.agentsOnCanvas[0] },
            x: 10,
            y: 20,
          },
          {
            entry: { type: "ability", item: state.abilitiesOnCanvas[0] },
            x: 30,
            y: 40,
          },
          {
            entry: { type: "text", item: state.textsOnCanvas[0] },
            x: 50,
            y: 60,
          },
          {
            entry: { type: "image", item: state.imagesOnCanvas[0] },
            x: 70,
            y: 80,
          },
          {
            entry: { type: "tool", item: state.toolIconsOnCanvas[0] },
            x: 500,
            y: 500,
          },
        ]);
      });

      expect(state.agentsOnCanvas.map(({ id, x, y }) => [id, x, y])).toEqual([
        ["agent-1", 10, 20],
        ["agent-2", 400, 400],
      ]);
      expect(state.abilitiesOnCanvas[0]).toMatchObject({ x: 30, y: 40 });
      expect(state.textsOnCanvas[0]).toMatchObject({ x: 50, y: 60 });
      expect(state.imagesOnCanvas[0]).toMatchObject({ x: 70, y: 80 });

      expect(notifiers.notifyAgentMoved).toHaveBeenCalledTimes(1);
      expect(notifiers.notifyAgentMoved).toHaveBeenCalledWith(
        expect.objectContaining({ id: "agent-1", x: 10, y: 20 }),
      );
      expect(notifiers.notifyAbilityMoved).toHaveBeenCalledWith(
        expect.objectContaining({ id: "ability-1", x: 30, y: 40 }),
      );
      expect(notifiers.notifyTextUpdated).toHaveBeenCalledWith(
        expect.objectContaining({ id: "text-1", x: 50, y: 60 }),
      );
      expect(notifiers.notifyImageMoved).toHaveBeenCalledWith(
        expect.objectContaining({ id: "image-1", x: 70, y: 80 }),
      );
      expect(notifiers.notifyToolIconMoved).toHaveBeenCalledWith(
        expect.objectContaining({ id: "tool-1", x: 500, y: 500 }),
      );
    });

    it("repositions attached tool icons when their agent moves", () => {
      const { result, state, notifiers } = setup({
        agentsOnCanvas: [createAgent("agent-1")],
        toolIconsOnCanvas: [
          createToolIcon("tool-1", {
            x: -58,
            y: 58,
            attachedToId: "agent-1",
          }),
        ],
      });

      act(() => {
        result.current.moveItems([
          {
            entry: { type: "agent", item: state.agentsOnCanvas[0] },
            x: 200,
            y: 100,
          },
        ]);
      });

      // A spike attaches to the bottom-right corner: +50 half-size, +8 padding.
      expect(state.toolIconsOnCanvas[0]).toMatchObject({
        id: "tool-1",
        x: 258,
        y: 158,
        attachedToId: "agent-1",
      });
      expect(notifiers.notifyToolIconMoved).toHaveBeenCalledWith(
        expect.objectContaining({ id: "tool-1", x: 258, y: 158 }),
      );
    });

    it("attaches a tool icon dropped on an agent", () => {
      const { result, state, notifiers } = setup({
        agentsOnCanvas: [createAgent("agent-1", { x: 100, y: 100 })],
        toolIconsOnCanvas: [createToolIcon("tool-1")],
      });

      act(() => {
        result.current.moveItems([
          {
            entry: { type: "tool", item: state.toolIconsOnCanvas[0] },
            x: 100,
            y: 100,
          },
        ]);
      });

      expect(state.toolIconsOnCanvas[0]).toMatchObject({
        id: "tool-1",
        x: 158,
        y: 158,
        attachedToId: "agent-1",
      });
      expect(notifiers.notifyToolIconMoved).toHaveBeenCalledWith(
        expect.objectContaining({ id: "tool-1", attachedToId: "agent-1" }),
      );
    });

    it("detaches a tool icon moved away from its agent", () => {
      const { result, state, notifiers } = setup({
        agentsOnCanvas: [createAgent("agent-1")],
        toolIconsOnCanvas: [
          createToolIcon("tool-1", {
            x: 58,
            y: 58,
            attachedToId: "agent-1",
          }),
        ],
      });

      act(() => {
        result.current.moveItems([
          {
            entry: { type: "tool", item: state.toolIconsOnCanvas[0] },
            x: 500,
            y: 500,
          },
        ]);
      });

      expect(state.toolIconsOnCanvas[0]).toMatchObject({
        id: "tool-1",
        x: 500,
        y: 500,
        attachedToId: undefined,
      });
      expect(notifiers.notifyToolIconMoved).toHaveBeenCalledWith(
        expect.objectContaining({ id: "tool-1", attachedToId: undefined }),
      );
    });

    it("attaches a vision cone dropped on an agent", () => {
      const { result, state, notifiers } = setup({
        agentsOnCanvas: [createAgent("agent-1", { x: 100, y: 100 })],
        abilitiesOnCanvas: [createAbility("cone-1")],
      });

      act(() => {
        result.current.moveItems([
          {
            entry: { type: "ability", item: state.abilitiesOnCanvas[0] },
            x: 100,
            y: 100,
          },
        ]);
      });

      expect(state.abilitiesOnCanvas).toHaveLength(1);
      expect(state.abilitiesOnCanvas[0]).toMatchObject({
        id: "cone-1",
        x: 100,
        y: 100,
        attachedToId: "agent-1",
      });
      expect(notifiers.notifyAbilityMoved).toHaveBeenCalledWith(
        expect.objectContaining({ id: "cone-1", attachedToId: "agent-1" }),
      );
    });

    it("replaces an existing vision cone on the same host", () => {
      const { result, state, notifiers } = setup({
        agentsOnCanvas: [createAgent("agent-1", { x: 100, y: 100 })],
        abilitiesOnCanvas: [
          createAbility("cone-1"),
          createAbility("cone-existing", { attachedToId: "agent-1" }),
        ],
      });

      act(() => {
        result.current.moveItems([
          {
            entry: { type: "ability", item: state.abilitiesOnCanvas[0] },
            x: 100,
            y: 100,
          },
        ]);
      });

      expect(state.abilitiesOnCanvas.map((ability) => ability.id)).toEqual([
        "cone-1",
      ]);
      expect(state.abilitiesOnCanvas[0]).toMatchObject({
        id: "cone-1",
        attachedToId: "agent-1",
      });
      expect(notifiers.notifyAbilityRemoved).toHaveBeenCalledWith(
        "cone-existing",
      );
      expect(notifiers.notifyAbilityMoved).toHaveBeenCalledWith(
        expect.objectContaining({ id: "cone-1" }),
      );
    });

    it("keeps icon-only vision cones detached", () => {
      const { result, state, notifiers } = setup({
        agentsOnCanvas: [createAgent("agent-1", { x: 100, y: 100 })],
        abilitiesOnCanvas: [createAbility("cone-1", { iconOnly: true })],
      });

      act(() => {
        result.current.moveItems([
          {
            entry: { type: "ability", item: state.abilitiesOnCanvas[0] },
            x: 100,
            y: 100,
          },
        ]);
      });

      expect(state.abilitiesOnCanvas[0]).toMatchObject({
        id: "cone-1",
        x: 100,
        y: 100,
      });
      expect(state.abilitiesOnCanvas[0].attachedToId).toBeUndefined();
      expect(notifiers.notifyAbilityMoved).toHaveBeenCalledWith(
        expect.objectContaining({ id: "cone-1" }),
      );
    });
  });
});
