"use client";

import type {
  AbilityCanvas,
  AbilityIconItem,
  Agent,
  AgentCanvas,
  CanvasBackground,
  CanvasPatchEntry,
  CanvasSelectionItem,
  ConnectingLine,
  DrawLine,
  IconSettings,
  ImageCanvas,
  MapOption,
  MapSide,
  PhaseState,
  TextCanvas,
  Tool,
  ToolIconCanvas,
  UndoableState,
} from "@/lib/types";
import type { FullSyncData } from "@/lib/websocket-types";
import type Konva from "konva";
import {
  createContext,
  type Dispatch,
  type RefObject,
  type SetStateAction,
  useContext,
  useMemo,
  type Context,
} from "react";
import {
  useCanvasAbilities,
  useCanvasAgents,
  useCanvasConnectingLines,
  useCanvasDrawLines,
  useCanvasEntities,
  useCanvasImages,
  useCanvasTexts,
  useCanvasToolIcons,
  type CanvasEntitiesContextValue,
  type CanvasEntitiesSnapshot,
} from "./canvas-entity-contexts";

export interface CanvasEntityActionsContextType {
  setAgentsOnCanvas: Dispatch<SetStateAction<AgentCanvas[]>>;
  setAbilitiesOnCanvas: Dispatch<SetStateAction<AbilityCanvas[]>>;
  setDrawLines: Dispatch<SetStateAction<DrawLine[]>>;
  setConnectingLines: Dispatch<SetStateAction<ConnectingLine[]>>;
  setTextsOnCanvas: Dispatch<SetStateAction<TextCanvas[]>>;
  setImagesOnCanvas: Dispatch<SetStateAction<ImageCanvas[]>>;
  setToolIconsOnCanvas: Dispatch<SetStateAction<ToolIconCanvas[]>>;
}

export interface CanvasViewContextType {
  selectedMap: MapOption;
  setSelectedMap: Dispatch<SetStateAction<MapOption>>;
  mapSide: MapSide;
  setMapSide: Dispatch<SetStateAction<MapSide>>;
  isMapTransitioning: boolean;
  setIsMapTransitioning: Dispatch<SetStateAction<boolean>>;
  showCallouts: boolean;
  setShowCallouts: Dispatch<SetStateAction<boolean>>;
  showUltOrbs: boolean;
  setShowUltOrbs: Dispatch<SetStateAction<boolean>>;
  showSpawnBarriers: boolean;
  setShowSpawnBarriers: Dispatch<SetStateAction<boolean>>;
  canvasBackground: CanvasBackground;
  setCanvasBackground: Dispatch<SetStateAction<CanvasBackground>>;
}

export interface CanvasUiContextType {
  selectedCanvasIcon: Agent | AbilityIconItem | ToolIconCanvas | null;
  setSelectedCanvasIcon: Dispatch<
    SetStateAction<Agent | AbilityIconItem | ToolIconCanvas | null>
  >;
  isSidebarDragActive: boolean;
  setIsSidebarDragActive: Dispatch<SetStateAction<boolean>>;
  isDraggingCanvasItem: boolean;
  setIsDraggingCanvasItem: Dispatch<SetStateAction<boolean>>;
  isAlly: boolean;
  setIsAlly: Dispatch<SetStateAction<boolean>>;
  tool: Tool;
  setTool: Dispatch<SetStateAction<Tool>>;
  isDrawMode: boolean;
  setIsDrawMode: Dispatch<SetStateAction<boolean>>;
  isDrawing: RefObject<boolean>;
  isDeleteSettingsOpen: boolean;
  setIsDeleteSettingsOpen: Dispatch<SetStateAction<boolean>>;
  editingTextId: string | null;
  setEditingTextId: Dispatch<SetStateAction<string | null>>;
  editingNoteTarget: CanvasSelectionItem | null;
  setEditingNoteTarget: Dispatch<SetStateAction<CanvasSelectionItem | null>>;
}

export interface CanvasSelectionContextType {
  selectedCanvasItems: CanvasSelectionItem[];
  setSelectedCanvasItems: Dispatch<SetStateAction<CanvasSelectionItem[]>>;
}

export interface CanvasScaleContextType {
  currentStageScale: number;
  setCurrentStageScale: Dispatch<SetStateAction<number>>;
}

export interface CanvasPhaseContextType {
  phases: PhaseState[];
  currentPhaseIndex: number;
  editedPhases: Set<number>;
  switchToPhase: (index: number) => void;
  duplicatePhase: (index: number) => void;
  transitionToPhase: (
    transitionFrom: PhaseState,
    transitionTo: PhaseState,
    duration: number,
  ) => Promise<void>;
  isTransitioning: RefObject<boolean>;
}

export interface CanvasHistoryContextType {
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  saveToHistory: () => void;
}

export interface CanvasActionsContextType {
  resetState: (resetAllPhases?: boolean) => void;
  applyRemoteState: (state: UndoableState) => void;
  rotateCanvasItemsForSideSwap: (
    onRotated?: (newPhases: PhaseState[]) => void,
  ) => void;
  getCurrentStateForSync: () => FullSyncData;
  getLatestPhases: () => PhaseState[];
  getLatestEntities: () => CanvasEntitiesSnapshot;
  enqueueCanvasPatchEntry: (entry: CanvasPatchEntry) => void;
  flushCanvasPatch: () => Promise<void>;
  hasPendingCanvasPatches: () => boolean;
  setCurrentStageScale: Dispatch<SetStateAction<number>>;
  agentsSettings: IconSettings;
  abilitiesSettings: IconSettings;
  updateAgentsSettings: (settings: Partial<IconSettings>) => void;
  updateAbilitiesSettings: (settings: Partial<IconSettings>) => void;
  registerNode: (id: string, node: Konva.Node) => void;
  unregisterNode: (id: string) => void;
  getRegisteredNode: (id: string) => Konva.Node | undefined;
  isLoadingLobby: boolean;
  isErrorLobby: boolean;
  lobbyError: Error | null;
  recenterCanvasCallback: RefObject<(() => void) | null>;
  onUndoRedoCallback: RefObject<
    | ((
        settledState: UndoableState,
        previousState: UndoableState,
        targetState: UndoableState,
      ) => void)
    | null
  >;
  onApplyHistoryStateCallback: RefObject<
    ((state: UndoableState, previousState: UndoableState) => void) | null
  >;
  notifyPhaseChangedCallback: RefObject<((phaseIndex: number) => void) | null>;
}

export interface CanvasContextType
  extends CanvasEntitiesContextValue,
    CanvasViewContextType,
    CanvasUiContextType,
    CanvasSelectionContextType,
    CanvasPhaseContextType,
    CanvasHistoryContextType,
    CanvasActionsContextType {}

export const CanvasEntityActionsContext = createContext<
  CanvasEntityActionsContextType | undefined
>(undefined);
export const CanvasViewContext = createContext<CanvasViewContextType | undefined>(
  undefined,
);
export const CanvasUiContext = createContext<CanvasUiContextType | undefined>(
  undefined,
);
export const CanvasSelectionContext = createContext<
  CanvasSelectionContextType | undefined
>(undefined);
export const CanvasScaleContext = createContext<CanvasScaleContextType | undefined>(
  undefined,
);
export const CanvasPhaseContext = createContext<CanvasPhaseContextType | undefined>(
  undefined,
);
export const CanvasHistoryContext = createContext<
  CanvasHistoryContextType | undefined
>(undefined);
export const CanvasActionsContext = createContext<
  CanvasActionsContextType | undefined
>(undefined);

const useRequiredContext = <T,>(
  context: Context<T | undefined>,
  hookName: string,
): T => {
  const value = useContext(context);
  if (value === undefined) {
    throw new Error(`${hookName} must be used within a CanvasProvider`);
  }
  return value;
};

export const useCanvasEntityActions = () =>
  useRequiredContext(CanvasEntityActionsContext, "useCanvasEntityActions");

export const useCanvasView = () =>
  useRequiredContext(CanvasViewContext, "useCanvasView");

export const useCanvasUi = () =>
  useRequiredContext(CanvasUiContext, "useCanvasUi");

export const useCanvasSelectionState = () =>
  useRequiredContext(CanvasSelectionContext, "useCanvasSelectionState");

export const useCanvasScale = () =>
  useRequiredContext(CanvasScaleContext, "useCanvasScale");

export const useCanvasPhase = () =>
  useRequiredContext(CanvasPhaseContext, "useCanvasPhase");

export const useCanvasHistory = () =>
  useRequiredContext(CanvasHistoryContext, "useCanvasHistory");

export const useCanvasActions = () =>
  useRequiredContext(CanvasActionsContext, "useCanvasActions");

export {
  useCanvasAbilities,
  useCanvasAgents,
  useCanvasConnectingLines,
  useCanvasDrawLines,
  useCanvasEntities,
  useCanvasImages,
  useCanvasTexts,
  useCanvasToolIcons,
};

export const useCanvas = (): CanvasContextType => {
  const entities = useCanvasEntities();
  const view = useCanvasView();
  const ui = useCanvasUi();
  const selection = useCanvasSelectionState();
  const phase = useCanvasPhase();
  const history = useCanvasHistory();
  const actions = useCanvasActions();

  return useMemo(
    () => ({
      ...entities,
      ...view,
      ...ui,
      ...selection,
      ...phase,
      ...history,
      ...actions,
    }),
    [entities, view, ui, selection, phase, history, actions],
  );
};
