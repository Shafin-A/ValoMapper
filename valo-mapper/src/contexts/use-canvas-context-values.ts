"use client";

import type { useCanvasState } from "@/hooks/canvas/use-canvas-state";
import {
  useMemo,
  type Dispatch,
  type RefObject,
  type SetStateAction,
} from "react";
import {
  type CanvasAbilitiesContextValue,
  type CanvasAgentsContextValue,
  type CanvasConnectingLinesContextValue,
  type CanvasDrawLinesContextValue,
  type CanvasImagesContextValue,
  type CanvasTextsContextValue,
  type CanvasToolIconsContextValue,
} from "./canvas-entity-contexts";
import {
  type CanvasActionsContextType,
  type CanvasEntityActionsContextType,
  type CanvasHistoryContextType,
  type CanvasPhaseContextType,
  type CanvasScaleContextType,
  type CanvasSelectionContextType,
  type CanvasUiContextType,
  type CanvasViewContextType,
} from "./canvas-context-core";
import type { UndoableState } from "@/lib/types";

type CanvasState = ReturnType<typeof useCanvasState>;

type CanvasContextRefs = {
  isMapTransitioning: boolean;
  setIsMapTransitioning: Dispatch<SetStateAction<boolean>>;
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
};

export const useCanvasContextValues = (
  canvasState: CanvasState,
  refs: CanvasContextRefs,
) => {
  const {
    isMapTransitioning,
    setIsMapTransitioning,
    recenterCanvasCallback,
    onUndoRedoCallback,
    onApplyHistoryStateCallback,
    notifyPhaseChangedCallback,
  } = refs;

  const agents = useMemo<CanvasAgentsContextValue>(
    () => ({
      agentsOnCanvas: canvasState.agentsOnCanvas,
      setAgentsOnCanvas: canvasState.setAgentsOnCanvas,
    }),
    [canvasState.agentsOnCanvas, canvasState.setAgentsOnCanvas],
  );

  const abilities = useMemo<CanvasAbilitiesContextValue>(
    () => ({
      abilitiesOnCanvas: canvasState.abilitiesOnCanvas,
      setAbilitiesOnCanvas: canvasState.setAbilitiesOnCanvas,
    }),
    [canvasState.abilitiesOnCanvas, canvasState.setAbilitiesOnCanvas],
  );

  const drawLines = useMemo<CanvasDrawLinesContextValue>(
    () => ({
      drawLines: canvasState.drawLines,
      setDrawLines: canvasState.setDrawLines,
    }),
    [canvasState.drawLines, canvasState.setDrawLines],
  );

  const connectingLines = useMemo<CanvasConnectingLinesContextValue>(
    () => ({
      connectingLines: canvasState.connectingLines,
      setConnectingLines: canvasState.setConnectingLines,
    }),
    [canvasState.connectingLines, canvasState.setConnectingLines],
  );

  const texts = useMemo<CanvasTextsContextValue>(
    () => ({
      textsOnCanvas: canvasState.textsOnCanvas,
      setTextsOnCanvas: canvasState.setTextsOnCanvas,
    }),
    [canvasState.textsOnCanvas, canvasState.setTextsOnCanvas],
  );

  const images = useMemo<CanvasImagesContextValue>(
    () => ({
      imagesOnCanvas: canvasState.imagesOnCanvas,
      setImagesOnCanvas: canvasState.setImagesOnCanvas,
    }),
    [canvasState.imagesOnCanvas, canvasState.setImagesOnCanvas],
  );

  const toolIcons = useMemo<CanvasToolIconsContextValue>(
    () => ({
      toolIconsOnCanvas: canvasState.toolIconsOnCanvas,
      setToolIconsOnCanvas: canvasState.setToolIconsOnCanvas,
    }),
    [canvasState.toolIconsOnCanvas, canvasState.setToolIconsOnCanvas],
  );

  const entityActions = useMemo<CanvasEntityActionsContextType>(
    () => ({
      setAgentsOnCanvas: canvasState.setAgentsOnCanvas,
      setAbilitiesOnCanvas: canvasState.setAbilitiesOnCanvas,
      setDrawLines: canvasState.setDrawLines,
      setConnectingLines: canvasState.setConnectingLines,
      setTextsOnCanvas: canvasState.setTextsOnCanvas,
      setImagesOnCanvas: canvasState.setImagesOnCanvas,
      setToolIconsOnCanvas: canvasState.setToolIconsOnCanvas,
    }),
    [
      canvasState.setAgentsOnCanvas,
      canvasState.setAbilitiesOnCanvas,
      canvasState.setDrawLines,
      canvasState.setConnectingLines,
      canvasState.setTextsOnCanvas,
      canvasState.setImagesOnCanvas,
      canvasState.setToolIconsOnCanvas,
    ],
  );

  const view = useMemo<CanvasViewContextType>(
    () => ({
      selectedMap: canvasState.selectedMap,
      setSelectedMap: canvasState.setSelectedMap,
      mapSide: canvasState.mapSide,
      setMapSide: canvasState.setMapSide,
      isMapTransitioning,
      setIsMapTransitioning,
      showCallouts: canvasState.showCallouts,
      setShowCallouts: canvasState.setShowCallouts,
      showUltOrbs: canvasState.showUltOrbs,
      setShowUltOrbs: canvasState.setShowUltOrbs,
      showSpawnBarriers: canvasState.showSpawnBarriers,
      setShowSpawnBarriers: canvasState.setShowSpawnBarriers,
      canvasBackground: canvasState.canvasBackground,
      setCanvasBackground: canvasState.setCanvasBackground,
    }),
    [
      canvasState.selectedMap,
      canvasState.setSelectedMap,
      canvasState.mapSide,
      canvasState.setMapSide,
      isMapTransitioning,
      setIsMapTransitioning,
      canvasState.showCallouts,
      canvasState.setShowCallouts,
      canvasState.showUltOrbs,
      canvasState.setShowUltOrbs,
      canvasState.showSpawnBarriers,
      canvasState.setShowSpawnBarriers,
      canvasState.canvasBackground,
      canvasState.setCanvasBackground,
    ],
  );

  const ui = useMemo<CanvasUiContextType>(
    () => ({
      selectedCanvasIcon: canvasState.selectedCanvasIcon,
      setSelectedCanvasIcon: canvasState.setSelectedCanvasIcon,
      isSidebarDragActive: canvasState.isSidebarDragActive,
      setIsSidebarDragActive: canvasState.setIsSidebarDragActive,
      isDraggingCanvasItem: canvasState.isDraggingCanvasItem,
      setIsDraggingCanvasItem: canvasState.setIsDraggingCanvasItem,
      isAlly: canvasState.isAlly,
      setIsAlly: canvasState.setIsAlly,
      tool: canvasState.tool,
      setTool: canvasState.setTool,
      isDrawMode: canvasState.isDrawMode,
      setIsDrawMode: canvasState.setIsDrawMode,
      isDrawing: canvasState.isDrawing,
      isDeleteSettingsOpen: canvasState.isDeleteSettingsOpen,
      setIsDeleteSettingsOpen: canvasState.setIsDeleteSettingsOpen,
      editingTextId: canvasState.editingTextId,
      setEditingTextId: canvasState.setEditingTextId,
      editingNoteTarget: canvasState.editingNoteTarget,
      setEditingNoteTarget: canvasState.setEditingNoteTarget,
    }),
    [
      canvasState.selectedCanvasIcon,
      canvasState.setSelectedCanvasIcon,
      canvasState.isSidebarDragActive,
      canvasState.setIsSidebarDragActive,
      canvasState.isDraggingCanvasItem,
      canvasState.setIsDraggingCanvasItem,
      canvasState.isAlly,
      canvasState.setIsAlly,
      canvasState.tool,
      canvasState.setTool,
      canvasState.isDrawMode,
      canvasState.setIsDrawMode,
      canvasState.isDrawing,
      canvasState.isDeleteSettingsOpen,
      canvasState.setIsDeleteSettingsOpen,
      canvasState.editingTextId,
      canvasState.setEditingTextId,
      canvasState.editingNoteTarget,
      canvasState.setEditingNoteTarget,
    ],
  );

  const selection = useMemo<CanvasSelectionContextType>(
    () => ({
      selectedCanvasItems: canvasState.selectedCanvasItems,
      setSelectedCanvasItems: canvasState.setSelectedCanvasItems,
    }),
    [canvasState.selectedCanvasItems, canvasState.setSelectedCanvasItems],
  );

  const scale = useMemo<CanvasScaleContextType>(
    () => ({
      currentStageScale: canvasState.currentStageScale,
      setCurrentStageScale: canvasState.setCurrentStageScale,
    }),
    [canvasState.currentStageScale, canvasState.setCurrentStageScale],
  );

  const phase = useMemo<CanvasPhaseContextType>(
    () => ({
      phases: canvasState.phases,
      currentPhaseIndex: canvasState.currentPhaseIndex,
      editedPhases: canvasState.editedPhases,
      switchToPhase: canvasState.switchToPhase,
      duplicatePhase: canvasState.duplicatePhase,
      transitionToPhase: canvasState.transitionToPhase,
      isTransitioning: canvasState.isTransitioning,
    }),
    [
      canvasState.phases,
      canvasState.currentPhaseIndex,
      canvasState.editedPhases,
      canvasState.switchToPhase,
      canvasState.duplicatePhase,
      canvasState.transitionToPhase,
      canvasState.isTransitioning,
    ],
  );

  const history = useMemo<CanvasHistoryContextType>(
    () => ({
      undo: canvasState.undo,
      redo: canvasState.redo,
      canUndo: canvasState.canUndo,
      canRedo: canvasState.canRedo,
      saveToHistory: canvasState.saveToHistory,
    }),
    [
      canvasState.undo,
      canvasState.redo,
      canvasState.canUndo,
      canvasState.canRedo,
      canvasState.saveToHistory,
    ],
  );

  const actions = useMemo<CanvasActionsContextType>(
    () => ({
      resetState: canvasState.resetState,
      applyRemoteState: canvasState.applyRemoteState,
      rotateCanvasItemsForSideSwap: canvasState.rotateCanvasItemsForSideSwap,
      getCurrentStateForSync: canvasState.getCurrentStateForSync,
      getLatestPhases: canvasState.getLatestPhases,
      getLatestEntities: canvasState.getLatestEntities,
      enqueueCanvasPatchEntry: canvasState.enqueueCanvasPatchEntry,
      flushCanvasPatch: canvasState.flushCanvasPatch,
      hasPendingCanvasPatches: canvasState.hasPendingCanvasPatches,
      setCurrentStageScale: canvasState.setCurrentStageScale,
      agentsSettings: canvasState.agentsSettings,
      abilitiesSettings: canvasState.abilitiesSettings,
      updateAgentsSettings: canvasState.updateAgentsSettings,
      updateAbilitiesSettings: canvasState.updateAbilitiesSettings,
      registerNode: canvasState.registerNode,
      unregisterNode: canvasState.unregisterNode,
      getRegisteredNode: canvasState.getRegisteredNode,
      isLoadingLobby: canvasState.isLoadingLobby,
      isErrorLobby: canvasState.isErrorLobby,
      lobbyError: canvasState.lobbyError,
      recenterCanvasCallback,
      onUndoRedoCallback,
      onApplyHistoryStateCallback,
      notifyPhaseChangedCallback,
    }),
    [
      canvasState.resetState,
      canvasState.applyRemoteState,
      canvasState.rotateCanvasItemsForSideSwap,
      canvasState.getCurrentStateForSync,
      canvasState.getLatestPhases,
      canvasState.getLatestEntities,
      canvasState.enqueueCanvasPatchEntry,
      canvasState.flushCanvasPatch,
      canvasState.hasPendingCanvasPatches,
      canvasState.setCurrentStageScale,
      canvasState.agentsSettings,
      canvasState.abilitiesSettings,
      canvasState.updateAgentsSettings,
      canvasState.updateAbilitiesSettings,
      canvasState.registerNode,
      canvasState.unregisterNode,
      canvasState.getRegisteredNode,
      canvasState.isLoadingLobby,
      canvasState.isErrorLobby,
      canvasState.lobbyError,
      recenterCanvasCallback,
      onUndoRedoCallback,
      onApplyHistoryStateCallback,
      notifyPhaseChangedCallback,
    ],
  );

  return {
    agents,
    abilities,
    drawLines,
    connectingLines,
    texts,
    images,
    toolIcons,
    entityActions,
    view,
    ui,
    selection,
    scale,
    phase,
    history,
    actions,
  };
};
