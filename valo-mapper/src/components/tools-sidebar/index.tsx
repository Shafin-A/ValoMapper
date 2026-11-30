import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarProvider,
} from "@/components/ui/sidebar";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { useCanvasActions, useCanvasView } from "@/contexts/canvas-context";
import { useCollaborativeCanvas } from "@/hooks/use-collaborative-canvas";
import { useSettings } from "@/contexts/settings-context";
import { MAP_OPTIONS, DEFAULT_MAP_OPTIONS, SIDEBAR_WIDTH } from "@/lib/consts";
import { Vector2d } from "konva/lib/types";
import { X } from "lucide-react";
import {
  Dispatch,
  RefObject,
  SetStateAction,
  Suspense,
  useEffect,
  useState,
} from "react";
import { useIsMobile } from "@/hooks/use-mobile";
import type { MapStageHandle } from "@/components/canvas";
import { IconsSection } from "./icons-section";
import { MapSelect } from "./map-select-button";
import { MapSettingsPopover } from "./map-settings-popover";
import { PhasePicker } from "./phase-picker";
import {
  ReplayRoundControls,
  type MatchReviewControls,
} from "./replay-round-controls";
import {
  ToolsSidebarLoadingSkeleton,
  ToolsSidebarStatus,
} from "./sidebar-status";
import { ToolsSection, type ToolsSectionAction } from "./tools-section";
import { useTranslations } from "next-intl";

type ToolsSidebarVariant = "lobby" | "match-review" | "replay";

interface ToolsSidebarProps {
  sidebarOpen: boolean;
  setSidebarOpen?: Dispatch<SetStateAction<boolean>>;
  mapPosition: Vector2d;
  stageRef?: RefObject<MapStageHandle | null>;
  reviewControls?: MatchReviewControls;
  saveAction?: ToolsSectionAction;
  variant?: ToolsSidebarVariant;
  showBackgroundSettings?: boolean;
}

export const ToolsSidebar = ({
  sidebarOpen,
  setSidebarOpen,
  mapPosition,
  stageRef,
  reviewControls,
  saveAction,
  variant = "lobby",
  showBackgroundSettings = false,
}: ToolsSidebarProps) => {
  const t = useTranslations("tools");
  const isMobile = useIsMobile();
  const isReplayVariant = variant === "replay";
  const { selectedMap, setSelectedMap, mapSide, setMapSide } = useCanvasView();
  const {
    resetState,
    isLoadingLobby,
    isErrorLobby,
    notifyPhaseChangedCallback,
    rotateCanvasItemsForSideSwap,
  } = useCanvasActions();

  const { agentsSettings } = useSettings();
  const { notifyPhaseChanged, notifyAllPhasesRotated } =
    useCollaborativeCanvas();
  const [showAllMaps, setShowAllMaps] = useState(false);

  useEffect(() => {
    notifyPhaseChangedCallback.current = notifyPhaseChanged;
    return () => {
      notifyPhaseChangedCallback.current = null;
    };
  }, [notifyPhaseChanged, notifyPhaseChangedCallback]);

  const handleMapSelect = (option: Parameters<typeof setSelectedMap>[0]) => {
    setSelectedMap(option);
    resetState(true);
    if (isMobile) {
      setSidebarOpen?.(false);
    }
  };

  const handleRotationToggle = () => {
    rotateCanvasItemsForSideSwap((newPhases) => {
      notifyAllPhasesRotated(newPhases);
    });
  };

  return (
    <SidebarProvider
      style={{
        ["--sidebar-width" as keyof React.CSSProperties]: `${SIDEBAR_WIDTH}px`,
        ["--sidebar-width-mobile" as keyof React.CSSProperties]: `${SIDEBAR_WIDTH}px`,
      }}
      open={sidebarOpen}
      onOpenChange={setSidebarOpen}
    >
      <Sidebar
        className="top-(--header-height) h-[calc(100svh-var(--header-height))]!"
        collapsible="offcanvas"
        side="left"
      >
        <SidebarHeader>
          <div className="flex flex-col gap-3 p-2">
            <div className="flex items-center justify-between">
              <span className="text-base font-semibold">{t("maps")}</span>
              <div className="flex items-center gap-1">
                <MapSettingsPopover
                  disabled={isLoadingLobby || isErrorLobby}
                  showBackgroundSettings={showBackgroundSettings}
                />
                {isMobile && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-10 w-10"
                    aria-label={t("closeMapsSidebar")}
                    onClick={() => setSidebarOpen?.(false)}
                  >
                    <X />
                  </Button>
                )}
              </div>
            </div>
            {isReplayVariant ? (
              <MapSelect
                readOnly
                mapOptions={[selectedMap]}
                selectedMap={selectedMap}
                setSelectedMap={setSelectedMap}
                allyColor={agentsSettings.allyColor}
                enemyColor={agentsSettings.enemyColor}
                mapSide={mapSide}
                setMapSide={setMapSide}
                onMapRotate={handleRotationToggle}
              />
            ) : (
              <>
                <MapSelect
                  mapOptions={showAllMaps ? MAP_OPTIONS : DEFAULT_MAP_OPTIONS}
                  selectedMap={selectedMap}
                  setSelectedMap={setSelectedMap}
                  onMapSelect={handleMapSelect}
                  allyColor={agentsSettings.allyColor}
                  enemyColor={agentsSettings.enemyColor}
                  mapSide={mapSide}
                  setMapSide={setMapSide}
                  onMapRotate={handleRotationToggle}
                  disabled={isLoadingLobby || isErrorLobby}
                />
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="show-all-maps"
                    checked={showAllMaps}
                    onCheckedChange={(checked) => setShowAllMaps(checked === true)}
                    disabled={isLoadingLobby || isErrorLobby}
                  />
                  <Label
                    htmlFor="show-all-maps"
                    className="text-xs text-muted-foreground cursor-pointer"
                  >
                    {t("allMaps")}
                  </Label>
                </div>
              </>
            )}
          </div>
        </SidebarHeader>

        <SidebarContent className="px-4 pb-4 relative">
          <Suspense fallback={<ToolsSidebarLoadingSkeleton />}>
            <div
              className={
                isLoadingLobby || isErrorLobby
                  ? "pointer-events-none opacity-50"
                  : ""
              }
            >
              {!isReplayVariant && reviewControls && (
                <ReplayRoundControls reviewControls={reviewControls} />
              )}

              {!isReplayVariant && <PhasePicker />}

              <ToolsSection
                mapPosition={mapPosition}
                stageRef={stageRef}
                saveAction={saveAction}
                onTextAdded={() => {
                  if (isMobile) {
                    setSidebarOpen?.(false);
                  }
                }}
              />
              <IconsSection setSidebarOpen={setSidebarOpen} />
            </div>
          </Suspense>

          <ToolsSidebarStatus
            isLoading={isLoadingLobby}
            isError={isErrorLobby}
          />
        </SidebarContent>
      </Sidebar>
    </SidebarProvider>
  );
};
