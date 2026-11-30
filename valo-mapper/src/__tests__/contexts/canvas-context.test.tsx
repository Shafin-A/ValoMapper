import { fireEvent, render, renderHook, screen } from "@testing-library/react";
import {
  CanvasProvider,
  useCanvas,
  useCanvasActions,
  useCanvasEntityActions,
  useCanvasHistory,
  useCanvasPhase,
  useCanvasScale,
  useCanvasSelectionState,
  useCanvasUi,
  useCanvasView,
} from "@/contexts/canvas-context";
import { useCanvasState } from "@/hooks/canvas";

jest.mock("@/hooks/canvas", () => ({
  useCanvasState: jest.fn(),
}));

const mockUseCanvasState = jest.mocked(useCanvasState);

const iconSettings = {
  scale: 1,
  borderOpacity: 1,
  borderWidth: 2,
  radius: 20,
  allyColor: "#42EEC7",
  enemyColor: "#FF4655",
};

const createCanvasState = () => {
  const setSelectedCanvasItems = jest.fn();
  const setEditingNoteTarget = jest.fn();

  return {
    agentsOnCanvas: [],
    setAgentsOnCanvas: jest.fn(),
    abilitiesOnCanvas: [],
    setAbilitiesOnCanvas: jest.fn(),
    drawLines: [],
    setDrawLines: jest.fn(),
    connectingLines: [],
    setConnectingLines: jest.fn(),
    textsOnCanvas: [],
    setTextsOnCanvas: jest.fn(),
    imagesOnCanvas: [],
    setImagesOnCanvas: jest.fn(),
    toolIconsOnCanvas: [],
    setToolIconsOnCanvas: jest.fn(),
    selectedMap: { id: "ascent", text: "Ascent", textColor: "text-white" },
    setSelectedMap: jest.fn(),
    mapSide: "attack" as const,
    setMapSide: jest.fn(),
    showCallouts: true,
    setShowCallouts: jest.fn(),
    showUltOrbs: false,
    setShowUltOrbs: jest.fn(),
    showSpawnBarriers: true,
    setShowSpawnBarriers: jest.fn(),
    canvasBackground: "grid" as const,
    setCanvasBackground: jest.fn(),
    selectedCanvasIcon: null,
    setSelectedCanvasIcon: jest.fn(),
    isSidebarDragActive: false,
    setIsSidebarDragActive: jest.fn(),
    isDraggingCanvasItem: false,
    setIsDraggingCanvasItem: jest.fn(),
    isAlly: true,
    setIsAlly: jest.fn(),
    tool: "pencil" as const,
    setTool: jest.fn(),
    isDrawMode: false,
    setIsDrawMode: jest.fn(),
    isDrawing: { current: false },
    isDeleteSettingsOpen: false,
    setIsDeleteSettingsOpen: jest.fn(),
    editingTextId: null,
    setEditingTextId: jest.fn(),
    editingNoteTarget: null,
    setEditingNoteTarget,
    selectedCanvasItems: [],
    setSelectedCanvasItems,
    currentStageScale: 1.25,
    setCurrentStageScale: jest.fn(),
    phases: [],
    currentPhaseIndex: 2,
    editedPhases: new Set([2]),
    switchToPhase: jest.fn(),
    duplicatePhase: jest.fn(),
    transitionToPhase: jest.fn(),
    isTransitioning: { current: false },
    undo: jest.fn(),
    redo: jest.fn(),
    canUndo: true,
    canRedo: false,
    saveToHistory: jest.fn(),
    resetState: jest.fn(),
    applyRemoteState: jest.fn(),
    rotateCanvasItemsForSideSwap: jest.fn(),
    getCurrentStateForSync: jest.fn(),
    getLatestPhases: jest.fn(() => []),
    getLatestEntities: jest.fn(),
    enqueueCanvasPatchEntry: jest.fn(),
    flushCanvasPatch: jest.fn(),
    hasPendingCanvasPatches: jest.fn(() => false),
    agentsSettings: iconSettings,
    abilitiesSettings: iconSettings,
    updateAgentsSettings: jest.fn(),
    updateAbilitiesSettings: jest.fn(),
    registerNode: jest.fn(),
    unregisterNode: jest.fn(),
    getRegisteredNode: jest.fn(),
    isLoadingLobby: false,
    isErrorLobby: false,
    lobbyError: null,
  };
};

const Probe = () => {
  const view = useCanvasView();
  const ui = useCanvasUi();
  const phase = useCanvasPhase();
  const history = useCanvasHistory();
  const actions = useCanvasActions();
  const selection = useCanvasSelectionState();
  const scale = useCanvasScale();
  const entityActions = useCanvasEntityActions();
  const canvas = useCanvas();

  return (
    <div>
      <span data-testid="map">{view.selectedMap.id}</span>
      <span data-testid="side">{view.mapSide}</span>
      <span data-testid="tool">{ui.tool}</span>
      <span data-testid="phase">{phase.currentPhaseIndex}</span>
      <span data-testid="history">{String(history.canUndo)}</span>
      <span data-testid="selection">{selection.selectedCanvasItems.length}</span>
      <span data-testid="scale">{scale.currentStageScale}</span>
      <span data-testid="combined-map">{canvas.selectedMap.id}</span>
      <span data-testid="combined-tool">{canvas.tool}</span>
      <span data-testid="lobby">{String(actions.isLoadingLobby)}</span>
      <button
        type="button"
        onClick={() => entityActions.setAgentsOnCanvas([])}
      >
        set agents
      </button>
      <button type="button" onClick={() => view.setMapSide("defense")}>
        set side
      </button>
    </div>
  );
};

describe("canvas context", () => {
  it("exposes state through focused hooks and the combined hook", () => {
    mockUseCanvasState.mockReturnValue(createCanvasState() as never);

    render(
      <CanvasProvider>
        <Probe />
      </CanvasProvider>,
    );

    expect(screen.getByTestId("map")).toHaveTextContent("ascent");
    expect(screen.getByTestId("side")).toHaveTextContent("attack");
    expect(screen.getByTestId("tool")).toHaveTextContent("pencil");
    expect(screen.getByTestId("phase")).toHaveTextContent("2");
    expect(screen.getByTestId("history")).toHaveTextContent("true");
    expect(screen.getByTestId("selection")).toHaveTextContent("0");
    expect(screen.getByTestId("scale")).toHaveTextContent("1.25");
    expect(screen.getByTestId("combined-map")).toHaveTextContent("ascent");
    expect(screen.getByTestId("combined-tool")).toHaveTextContent("pencil");
    expect(screen.getByTestId("lobby")).toHaveTextContent("false");
  });

  it("forwards entity and view setters from the canvas state", () => {
    const canvasState = createCanvasState();
    mockUseCanvasState.mockReturnValue(canvasState as never);

    render(
      <CanvasProvider>
        <Probe />
      </CanvasProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "set agents" }));
    fireEvent.click(screen.getByRole("button", { name: "set side" }));

    expect(canvasState.setAgentsOnCanvas).toHaveBeenCalledWith([]);
    expect(canvasState.setMapSide).toHaveBeenCalledWith("defense");
  });

  it("clears selection and note target when the canvas scope changes", () => {
    const canvasState = createCanvasState();
    mockUseCanvasState.mockReturnValue(canvasState as never);

    const { rerender } = render(
      <CanvasProvider>
        <Probe />
      </CanvasProvider>,
    );

    canvasState.setSelectedCanvasItems.mockClear();
    canvasState.setEditingNoteTarget.mockClear();

    mockUseCanvasState.mockReturnValue({
      ...canvasState,
      currentPhaseIndex: 3,
    } as never);
    rerender(
      <CanvasProvider>
        <Probe />
      </CanvasProvider>,
    );

    expect(canvasState.setSelectedCanvasItems).toHaveBeenCalledWith([]);
    expect(canvasState.setEditingNoteTarget).toHaveBeenCalledWith(null);
  });

  it("requires a canvas provider", () => {
    expect(() => renderHook(() => useCanvasView())).toThrow(
      "useCanvasView must be used within a CanvasProvider",
    );
  });
});
