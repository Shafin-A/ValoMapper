"use client";

import { useCanvasState } from "@/hooks/canvas";
import type { UndoableState } from "@/lib/types";
import {
  type FC,
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { filterExistingSelection } from "@/lib/canvas-selection";
import { CanvasEntityProviders } from "./canvas-entity-contexts";
import {
  CanvasActionsContext,
  CanvasEntityActionsContext,
  CanvasHistoryContext,
  CanvasPhaseContext,
  CanvasScaleContext,
  CanvasSelectionContext,
  CanvasUiContext,
  CanvasViewContext,
} from "./canvas-context-core";
import { DrawingPreviewProvider } from "./drawing-preview-context";
import { HoveredElementProvider } from "./hover-context";
import { useCanvasContextValues } from "./use-canvas-context-values";

interface CanvasProviderProps {
  children: ReactNode;
  initialPhaseCount?: number;
  initialState?: Partial<UndoableState>;
}

export const CanvasProvider: FC<CanvasProviderProps> = ({
  children,
  initialPhaseCount,
  initialState,
}) => {
  const onApplyHistoryStateCallback = useRef<
    ((state: UndoableState, previousState: UndoableState) => void) | null
  >(null);
  const onUndoRedoCallback = useRef<
    | ((
        settledState: UndoableState,
        previousState: UndoableState,
        targetState: UndoableState,
      ) => void)
    | null
  >(null);
  const notifyPhaseChangedCallback = useRef<
    ((phaseIndex: number) => void) | null
  >(null);

  const handleApplyHistoryState = useCallback(
    (state: UndoableState, previousState: UndoableState) => {
      onApplyHistoryStateCallback.current?.(state, previousState);
    },
    [],
  );

  const handleHistoryReplaySettled = useCallback(
    (
      settledState: UndoableState,
      previousState: UndoableState,
      targetState: UndoableState,
    ) => {
      onUndoRedoCallback.current?.(
        settledState,
        previousState,
        targetState,
      );
    },
    [],
  );

  const canvasState = useCanvasState({
    initialPhaseCount,
    initialState,
    onApplyHistoryState: handleApplyHistoryState,
    onHistoryReplaySettled: handleHistoryReplaySettled,
  });
  const [isMapTransitioning, setIsMapTransitioning] = useState(false);
  const recenterCanvasCallback = useRef<(() => void) | null>(null);

  const {
    setSelectedCanvasItems,
    setEditingNoteTarget,
    agentsOnCanvas,
    abilitiesOnCanvas,
    textsOnCanvas,
    imagesOnCanvas,
    toolIconsOnCanvas,
    currentPhaseIndex,
    selectedMap,
    mapSide,
    isDrawMode,
    editingTextId,
  } = canvasState;

  useEffect(() => {
    setSelectedCanvasItems([]);
    setEditingNoteTarget(null);
  }, [
    currentPhaseIndex,
    selectedMap.id,
    mapSide,
    isDrawMode,
    setSelectedCanvasItems,
    setEditingNoteTarget,
  ]);

  useEffect(() => {
    if (editingTextId) {
      setSelectedCanvasItems([]);
    }
  }, [editingTextId, setSelectedCanvasItems]);

  useEffect(() => {
    setSelectedCanvasItems((previous) => {
      if (previous.length === 0) return previous;

      const next = filterExistingSelection(
        {
          agentsOnCanvas,
          abilitiesOnCanvas,
          textsOnCanvas,
          imagesOnCanvas,
          toolIconsOnCanvas,
        },
        previous,
      );

      return next.length === previous.length ? previous : next;
    });
  }, [
    agentsOnCanvas,
    abilitiesOnCanvas,
    textsOnCanvas,
    imagesOnCanvas,
    toolIconsOnCanvas,
    setSelectedCanvasItems,
  ]);

  const values = useCanvasContextValues(canvasState, {
    isMapTransitioning,
    setIsMapTransitioning,
    recenterCanvasCallback,
    onUndoRedoCallback,
    onApplyHistoryStateCallback,
    notifyPhaseChangedCallback,
  });

  return (
    <CanvasActionsContext.Provider value={values.actions}>
      <CanvasHistoryContext.Provider value={values.history}>
        <CanvasViewContext.Provider value={values.view}>
          <CanvasPhaseContext.Provider value={values.phase}>
            <CanvasUiContext.Provider value={values.ui}>
              <CanvasSelectionContext.Provider value={values.selection}>
                <CanvasScaleContext.Provider value={values.scale}>
                  <CanvasEntityActionsContext.Provider
                    value={values.entityActions}
                  >
                    <CanvasEntityProviders
                      agents={values.agents}
                      abilities={values.abilities}
                      drawLines={values.drawLines}
                      connectingLines={values.connectingLines}
                      texts={values.texts}
                      images={values.images}
                      toolIcons={values.toolIcons}
                    >
                      <HoveredElementProvider>
                        <DrawingPreviewProvider>{children}</DrawingPreviewProvider>
                      </HoveredElementProvider>
                    </CanvasEntityProviders>
                  </CanvasEntityActionsContext.Provider>
                </CanvasScaleContext.Provider>
              </CanvasSelectionContext.Provider>
            </CanvasUiContext.Provider>
          </CanvasPhaseContext.Provider>
        </CanvasViewContext.Provider>
      </CanvasHistoryContext.Provider>
    </CanvasActionsContext.Provider>
  );
};

export {
  useCanvas,
  useCanvasAbilities,
  useCanvasActions,
  useCanvasAgents,
  useCanvasConnectingLines,
  useCanvasDrawLines,
  useCanvasEntities,
  useCanvasEntityActions,
  useCanvasHistory,
  useCanvasImages,
  useCanvasPhase,
  useCanvasScale,
  useCanvasSelectionState,
  useCanvasTexts,
  useCanvasToolIcons,
  useCanvasUi,
  useCanvasView,
} from "./canvas-context-core";
export type { CanvasContextType } from "./canvas-context-core";
