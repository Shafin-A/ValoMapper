import { render, screen } from "@testing-library/react";
import { MapStage } from "@/components/canvas";
import {
  useCanvasActions,
  useCanvasEntities,
  useCanvasUi,
  useCanvasView,
} from "@/contexts/canvas-context";
import { useSendCursorPosition } from "@/contexts/websocket-context";
import { useCanvasEvents } from "@/hooks/canvas";
import { useCommitCount } from "@/lib/perf-beacon";
import { useIsMobile } from "@/hooks/use-mobile";

jest.mock("@/lib/konva-config", () => ({}));

jest.mock("react-konva", () => ({
  Stage: ({ children }: { children?: React.ReactNode }) => (
    <div data-testid="konva-stage">{children}</div>
  ),
  Layer: ({ children }: { children?: React.ReactNode }) => <div>{children}</div>,
}));

jest.mock("@/components/collaboration", () => ({
  RemoteCursors: () => null,
}));

jest.mock("@/components/canvas/context-menu-popover", () => ({
  ContextMenuPopover: () => null,
}));

jest.mock("@/components/canvas/canvas-abilities", () => ({
  CanvasAbilities: () => <div data-testid="canvas-abilities" />,
}));
jest.mock("@/components/canvas/canvas-agents", () => ({
  CanvasAgents: () => <div data-testid="canvas-agents" />,
}));
jest.mock("@/components/canvas/canvas-callouts", () => ({
  CanvasCallouts: () => null,
}));
jest.mock("@/components/canvas/canvas-connecting-lines", () => ({
  CanvasConnectingLines: () => null,
}));
jest.mock("@/components/canvas/canvas-ult-orbs", () => ({
  CanvasUltOrbs: () => null,
}));
jest.mock("@/components/canvas/canvas-spawn-barriers", () => ({
  CanvasSpawnBarriers: () => null,
}));
jest.mock("@/components/canvas/canvas-texts", () => ({
  CanvasTexts: () => null,
}));
jest.mock("@/components/canvas/canvas-images", () => ({
  CanvasImages: () => null,
}));
jest.mock("@/components/canvas/canvas-map-background", () => ({
  CanvasMapBackground: () => <div data-testid="canvas-map-background" />,
}));
jest.mock("@/components/canvas/canvas-draw-lines", () => ({
  CanvasDrawLines: () => null,
}));
jest.mock("@/components/canvas/canvas-note-preview", () => ({
  CanvasNotePreview: () => null,
}));
jest.mock("@/components/canvas/note-editor-dialog", () => ({
  NoteEditorDialog: () => null,
}));
jest.mock("@/components/canvas/canvas-selection-overlay", () => ({
  CanvasSelectionOverlay: () => null,
}));
jest.mock("@/components/canvas/delete-zone", () => ({
  DeleteZone: () => null,
}));
jest.mock("@/components/canvas/canvas-tool-icons", () => ({
  CanvasToolIcons: () => <div data-testid="canvas-tool-icons" />,
}));
jest.mock("@/components/canvas/fullscreen-image-modal", () => ({
  FullscreenImageModal: () => null,
}));
jest.mock("@/components/canvas/lineup-view-dialog", () => ({
  LineupViewDialog: () => null,
}));
jest.mock("@/components/canvas/mobile-text-editor-host", () => ({
  MobileTextEditorHost: () => null,
}));

jest.mock("@/hooks/use-mobile", () => ({
  useIsMobile: jest.fn(() => false),
}));

jest.mock("@/lib/perf-beacon", () => ({
  useCommitCount: jest.fn(),
}));

jest.mock("@/contexts/websocket-context", () => ({
  useSendCursorPosition: jest.fn(() => jest.fn()),
}));

jest.mock("@/hooks/canvas", () => ({
  useCanvasEvents: jest.fn(),
}));

jest.mock("@/contexts/canvas-context", () => ({
  useCanvasEntities: jest.fn(),
  useCanvasUi: jest.fn(),
  useCanvasActions: jest.fn(),
  useCanvasView: jest.fn(),
}));

const mockUseCanvasEntities = jest.mocked(useCanvasEntities);
const mockUseCanvasUi = jest.mocked(useCanvasUi);
const mockUseCanvasActions = jest.mocked(useCanvasActions);
const mockUseCanvasView = jest.mocked(useCanvasView);
const mockUseCanvasEvents = jest.mocked(useCanvasEvents);
const mockUseCommitCount = jest.mocked(useCommitCount);
const mockUseSendCursorPosition = jest.mocked(useSendCursorPosition);
const mockUseIsMobile = jest.mocked(useIsMobile);

const setup = ({ isMobile = false }: { isMobile?: boolean } = {}) => {
  mockUseIsMobile.mockReturnValue(isMobile);
  mockUseCanvasEntities.mockReturnValue({
    agentsOnCanvas: [],
    abilitiesOnCanvas: [],
    textsOnCanvas: [],
    imagesOnCanvas: [],
    toolIconsOnCanvas: [],
  } as never);
  mockUseCanvasUi.mockReturnValue({
    isDrawMode: false,
    setIsDraggingCanvasItem: jest.fn(),
  } as never);
  mockUseCanvasActions.mockReturnValue({
    setCurrentStageScale: jest.fn(),
  } as never);
  mockUseCanvasView.mockReturnValue({
    canvasBackground: "grid",
  } as never);
  mockUseSendCursorPosition.mockReturnValue(jest.fn());
  mockUseCommitCount.mockReturnValue(undefined);
  mockUseCanvasEvents.mockReturnValue({
    handleWheel: jest.fn(),
    handleZoomIn: jest.fn(),
    handleZoomOut: jest.fn(),
    handleResetZoom: jest.fn(),
    handleTouchStart: jest.fn(),
    handleTouchMove: jest.fn(),
    handleTouchEnd: jest.fn(),
    handleTouchCancel: jest.fn(),
    handleStageMouseDown: jest.fn(),
    handleStagePointerUp: jest.fn(),
    handleStageMouseLeave: jest.fn(),
    handleStageMouseEnter: jest.fn(),
    handleStageMouseMove: jest.fn(),
    handleContextMenu: jest.fn(),
    handleDelete: jest.fn(),
    handleEditNote: jest.fn(),
    handleDuplicate: jest.fn(),
    handleToggleAlly: jest.fn(),
    handleToggleAgentDead: jest.fn(),
    handleSwapAbility: jest.fn(),
    handleToggleAbilityIconOnly: jest.fn(),
    handleToggleAbilityOuterCircle: jest.fn(),
    handleRemoveAttachedVisionCone: jest.fn(),
    handleDetachVisionCone: jest.fn(),
    handlePopoverOpenChange: jest.fn(),
    handleDragMove: jest.fn(),
    contextMenu: {
      open: false,
      x: 0,
      y: 0,
      anchorType: "agent",
      anchorId: "",
      targetItems: [],
      capabilities: {
        canSwapAbility: false,
        canRemoveAttachedVisionCone: false,
        canEditNote: false,
        canToggleAlly: false,
        canToggleAgentDead: false,
        canToggleAbilityIconOnly: false,
        canToggleAbilityOuterCircle: false,
        canDetachVisionCone: false,
      },
    },
    selectionDrag: {},
    currentLineRef: { current: null },
    deleteGroupRef: { current: null },
  } as never);
};

const renderStage = () =>
  render(
    <MapStage width={800} height={600} scale={1} mapPosition={{ x: 0, y: 0 }} />,
  );

describe("MapStage", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders the stage and canvas layers", () => {
    setup();

    renderStage();

    expect(screen.getByTestId("konva-stage")).toBeInTheDocument();
    expect(screen.getByTestId("canvas-map-background")).toBeInTheDocument();
    expect(screen.getByTestId("canvas-abilities")).toBeInTheDocument();
    expect(screen.getByTestId("canvas-agents")).toBeInTheDocument();
    expect(screen.getByTestId("canvas-tool-icons")).toBeInTheDocument();
  });

  it("applies the canvas background class", () => {
    setup();

    const { container } = renderStage();

    expect(
      container.querySelector(".lobby-canvas-background-grid"),
    ).toBeInTheDocument();
  });

  it("shows mobile zoom controls on mobile", () => {
    setup({ isMobile: true });

    renderStage();

    expect(screen.getByLabelText("Zoom in")).toBeInTheDocument();
    expect(screen.getByLabelText("Zoom out")).toBeInTheDocument();
    expect(screen.getByLabelText("Fit map")).toBeInTheDocument();
  });

  it("hides mobile zoom controls on desktop", () => {
    setup();

    renderStage();

    expect(screen.queryByLabelText("Zoom in")).not.toBeInTheDocument();
  });
});
