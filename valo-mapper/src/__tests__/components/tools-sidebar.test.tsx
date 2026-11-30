import { fireEvent, render, screen } from "@testing-library/react";
import { ToolsSidebar } from "@/components/tools-sidebar";
import {
  useCanvasActions,
  useCanvasPhase,
  useCanvasView,
} from "@/contexts/canvas-context";
import { useSettings } from "@/contexts/settings-context";
import { useCollaborativeCanvas } from "@/hooks/use-collaborative-canvas";
import { useIsMobile } from "@/hooks/use-mobile";
import type { PhaseState } from "@/lib/types";

jest.mock("@/contexts/canvas-context", () => ({
  useCanvasView: jest.fn(),
  useCanvasPhase: jest.fn(),
  useCanvasActions: jest.fn(),
}));

jest.mock("@/contexts/settings-context", () => ({
  useSettings: jest.fn(),
}));

jest.mock("@/hooks/use-collaborative-canvas", () => ({
  useCollaborativeCanvas: jest.fn(),
}));

jest.mock("@/hooks/use-mobile", () => ({
  useIsMobile: jest.fn(() => false),
}));

jest.mock("@/components/tools-sidebar/map-select-button", () => ({
  MapSelect: () => <div data-testid="map-select" />,
}));

jest.mock("@/components/tools-sidebar/tools-section", () => ({
  ToolsSection: () => <div data-testid="tools-section" />,
}));

jest.mock("@/components/tools-sidebar/icons-section", () => ({
  IconsSection: () => <div data-testid="icons-section" />,
}));

jest.mock("@/components/shared/info-hint", () => ({
  InfoHint: ({
    label,
    children,
  }: {
    label: string;
    children: React.ReactNode;
  }) => (
    <div>
      <span>{label}</span>
      {children}
    </div>
  ),
}));

const mockUseCanvasView = jest.mocked(useCanvasView);
const mockUseCanvasPhase = jest.mocked(useCanvasPhase);
const mockUseCanvasActions = jest.mocked(useCanvasActions);
const mockUseSettings = jest.mocked(useSettings);
const mockUseCollaborativeCanvas = jest.mocked(useCollaborativeCanvas);
const mockUseIsMobile = jest.mocked(useIsMobile);

const emptyPhase = (): PhaseState => ({
  agentsOnCanvas: [],
  abilitiesOnCanvas: [],
  drawLines: [],
  connectingLines: [],
  textsOnCanvas: [],
  imagesOnCanvas: [],
  toolIconsOnCanvas: [],
});

const setup = ({
  isLoadingLobby = false,
  isErrorLobby = false,
}: {
  isLoadingLobby?: boolean;
  isErrorLobby?: boolean;
} = {}) => {
  const setShowCallouts = jest.fn();
  const switchToPhase = jest.fn();
  const transitionToPhase = jest.fn().mockResolvedValue(undefined);

  mockUseIsMobile.mockReturnValue(false);
  mockUseCanvasView.mockReturnValue({
    selectedMap: { id: "ascent", text: "Ascent", textColor: "text-white" },
    setSelectedMap: jest.fn(),
    mapSide: "attack",
    setMapSide: jest.fn(),
    showCallouts: false,
    setShowCallouts,
    showUltOrbs: false,
    setShowUltOrbs: jest.fn(),
    showSpawnBarriers: false,
    setShowSpawnBarriers: jest.fn(),
    canvasBackground: "none",
    setCanvasBackground: jest.fn(),
  } as never);
  mockUseCanvasPhase.mockReturnValue({
    phases: Array.from({ length: 10 }, emptyPhase),
    currentPhaseIndex: 0,
    switchToPhase,
    transitionToPhase,
    isTransitioning: { current: false },
    editedPhases: new Set<number>(),
  } as never);
  mockUseCanvasActions.mockReturnValue({
    resetState: jest.fn(),
    isLoadingLobby,
    isErrorLobby,
    notifyPhaseChangedCallback: { current: null },
    rotateCanvasItemsForSideSwap: jest.fn(),
  } as never);
  mockUseSettings.mockReturnValue({
    agentsSettings: {
      allyColor: "#42EEC7",
      enemyColor: "#FF4655",
    },
  } as never);
  mockUseCollaborativeCanvas.mockReturnValue({
    notifyPhaseChanged: jest.fn(),
    notifyAllPhasesRotated: jest.fn(),
  } as never);

  return {
    setShowCallouts,
    switchToPhase,
    transitionToPhase,
  };
};

describe("ToolsSidebar", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders the maps, tools and phases sections", () => {
    setup();

    render(<ToolsSidebar sidebarOpen mapPosition={{ x: 0, y: 0 }} />);

    expect(screen.getByTestId("map-select")).toBeInTheDocument();
    expect(screen.getByTestId("tools-section")).toBeInTheDocument();
    expect(screen.getByTestId("icons-section")).toBeInTheDocument();
    expect(screen.getByLabelText("Phase 1")).toBeInTheDocument();
    expect(screen.getByLabelText("Phase 10")).toBeInTheDocument();
  });

  it("toggles map settings from the map settings popover", () => {
    const { setShowCallouts } = setup();

    render(<ToolsSidebar sidebarOpen mapPosition={{ x: 0, y: 0 }} />);

    fireEvent.click(screen.getByLabelText("Map settings"));
    fireEvent.click(
      screen.getByRole("switch", { name: "Show Map Callouts" }),
    );

    expect(setShowCallouts).toHaveBeenCalledWith(true);
  });

  it("shows the lobby loading overlay", () => {
    setup({ isLoadingLobby: true });

    render(<ToolsSidebar sidebarOpen mapPosition={{ x: 0, y: 0 }} />);

    expect(screen.getByText("Loading tools...")).toBeInTheDocument();
  });

  it("shows the lobby error overlay", () => {
    setup({ isErrorLobby: true });

    render(<ToolsSidebar sidebarOpen mapPosition={{ x: 0, y: 0 }} />);

    expect(screen.getByText("Failed to load lobby")).toBeInTheDocument();
    expect(screen.getByText("Please try again later")).toBeInTheDocument();
  });
});
