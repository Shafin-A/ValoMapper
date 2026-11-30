"use client";

import { useWebSocket } from "@/contexts/websocket-context";
import { useCanvasActions, useCanvasPhase } from "@/contexts/canvas-context";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
} from "react";
import {
  CanvasPatchEntry,
  DrawLine,
  MapOption,
  MapSide,
  IconSettings,
  PhaseState,
} from "@/lib/types";
import type { SettingsChangedData } from "@/lib/websocket-types";
import { debounce } from "@/lib/utils";
import {
  enqueueCanvasPhaseSnapshot,
  splitDrawLineIntoChunks,
} from "@/lib/canvas-patches";

type CanvasChange = {
  entity: string;
  action: "add" | "update" | "remove";
  id?: string;
  payload?: Record<string, unknown>;
  broadcast?: () => void;
};

type EntityBroadcasters<T extends { id: string }> = {
  add: (item: T, phaseIndex: number) => void;
  update: (item: T, phaseIndex: number) => void;
  remove: (id: string, phaseIndex: number) => void;
};

const createEntityNotifier = <T extends { id: string }>(
  entity: string,
  broadcasters: EntityBroadcasters<T>,
  notifyChange: (change: CanvasChange) => void,
  currentPhaseIndex: number,
) => ({
  add: (item: T) =>
    notifyChange({
      entity,
      action: "add",
      id: item.id,
      payload: item as Record<string, unknown>,
      broadcast: () => broadcasters.add(item, currentPhaseIndex),
    }),
  update: (item: T) =>
    notifyChange({
      entity,
      action: "update",
      id: item.id,
      payload: item as Record<string, unknown>,
      broadcast: () => broadcasters.update(item, currentPhaseIndex),
    }),
  remove: (id: string) =>
    notifyChange({
      entity,
      action: "remove",
      id,
      broadcast: () => broadcasters.remove(id, currentPhaseIndex),
    }),
});

type SettingsPayloadKey = "agentsSettings" | "abilitiesSettings";

const createSettingsSender = ({
  entity,
  payloadKey,
  broadcastSettings,
  enqueueCanvasPatchEntry,
  isConnected,
}: {
  entity: "agents_settings" | "abilities_settings";
  payloadKey: SettingsPayloadKey;
  broadcastSettings: (settings: SettingsChangedData) => void;
  enqueueCanvasPatchEntry: (entry: CanvasPatchEntry) => void;
  isConnected: boolean;
}) =>
  debounce((updatedSettings: IconSettings, phaseIndex: number) => {
    enqueueCanvasPatchEntry({
      entity,
      action: "update",
      phaseIndex,
      payload: { [payloadKey]: updatedSettings },
    });

    if (isConnected) {
      broadcastSettings({ [payloadKey]: updatedSettings });
    }
  }, 120);

const useCollaborativeCanvasActions = () => {
  const {
    currentPhaseIndex,
    editedPhases,
  } = useCanvasPhase();

  const {
    agentsSettings,
    abilitiesSettings,
    updateAgentsSettings,
    updateAbilitiesSettings,
    getLatestPhases,
    enqueueCanvasPatchEntry,
    flushCanvasPatch,
  } = useCanvasActions();

  const drawLineChunks = useRef<Record<string, string[]>>({});

  const syncedPhasesRef = useRef<Set<number>>(new Set());

  useEffect(() => {
    syncedPhasesRef.current.forEach((phaseIndex) => {
      if (!editedPhases.has(phaseIndex)) {
        syncedPhasesRef.current.delete(phaseIndex);
      }
    });
  }, [editedPhases]);

  const syncPhaseIfNecessary = useCallback(
    (phaseIndex: number) => {
      if (editedPhases.has(phaseIndex)) return;
      if (syncedPhasesRef.current.has(phaseIndex)) return;

      syncedPhasesRef.current.add(phaseIndex);

      const phase = getLatestPhases()[phaseIndex];
      if (!phase) return;

      enqueueCanvasPhaseSnapshot({
        phase,
        phaseIndex,
        editedPhases,
        enqueue: enqueueCanvasPatchEntry,
      });
    },
    [editedPhases, getLatestPhases, enqueueCanvasPatchEntry],
  );

  const syncPhaseIfNecessaryRef = useRef(syncPhaseIfNecessary);

  useEffect(() => {
    syncPhaseIfNecessaryRef.current = syncPhaseIfNecessary;
  }, [syncPhaseIfNecessary]);

  const {
    status,
    broadcastAgentAdded,
    broadcastAgentMoved,
    broadcastAgentRemoved,
    broadcastAbilityAdded,
    broadcastAbilityMoved,
    broadcastAbilityRemoved,
    broadcastLineDrawn,
    broadcastLineRemoved,
    broadcastConnLineAdded,
    broadcastConnLineUpdated,
    broadcastConnLineRemoved,
    broadcastTextAdded,
    broadcastTextUpdated,
    broadcastTextRemoved,
    broadcastImageAdded,
    broadcastImageMoved,
    broadcastImageUpdated,
    broadcastImageRemoved,
    broadcastStateSync,
    broadcastToolIconAdded,
    broadcastToolIconMoved,
    broadcastToolIconRemoved,
    broadcastMapChanged,
    broadcastSideChanged,
    broadcastPhaseChanged,
    broadcastSettingsChanged,
  } = useWebSocket();

  const isConnected = status === "connected";

  const notifyChange = useCallback(
    ({ entity, action, id, payload, broadcast }: CanvasChange) => {
      syncPhaseIfNecessaryRef.current(currentPhaseIndex);
      enqueueCanvasPatchEntry({
        entity,
        action,
        phaseIndex: currentPhaseIndex,
        id,
        payload,
      });

      if (isConnected) {
        broadcast?.();
      }
    },
    [isConnected, currentPhaseIndex, enqueueCanvasPatchEntry],
  );

  const entityNotifiers = useMemo(() => {
    const agent = createEntityNotifier(
      "agent",
      {
        add: broadcastAgentAdded,
        update: broadcastAgentMoved,
        remove: broadcastAgentRemoved,
      },
      notifyChange,
      currentPhaseIndex,
    );
    const ability = createEntityNotifier(
      "ability",
      {
        add: broadcastAbilityAdded,
        update: broadcastAbilityMoved,
        remove: broadcastAbilityRemoved,
      },
      notifyChange,
      currentPhaseIndex,
    );
    const connectingLine = createEntityNotifier(
      "connectingline",
      {
        add: broadcastConnLineAdded,
        update: broadcastConnLineUpdated,
        remove: broadcastConnLineRemoved,
      },
      notifyChange,
      currentPhaseIndex,
    );
    const text = createEntityNotifier(
      "text",
      {
        add: broadcastTextAdded,
        update: broadcastTextUpdated,
        remove: broadcastTextRemoved,
      },
      notifyChange,
      currentPhaseIndex,
    );
    const image = createEntityNotifier(
      "image",
      {
        add: broadcastImageAdded,
        update: broadcastImageMoved,
        remove: broadcastImageRemoved,
      },
      notifyChange,
      currentPhaseIndex,
    );
    const imageUpdated = createEntityNotifier(
      "image",
      {
        add: broadcastImageAdded,
        update: broadcastImageUpdated,
        remove: broadcastImageRemoved,
      },
      notifyChange,
      currentPhaseIndex,
    );
    const toolIcon = createEntityNotifier(
      "toolicon",
      {
        add: broadcastToolIconAdded,
        update: broadcastToolIconMoved,
        remove: broadcastToolIconRemoved,
      },
      notifyChange,
      currentPhaseIndex,
    );

    return {
      notifyAgentAdded: agent.add,
      notifyAgentMoved: agent.update,
      notifyAgentRemoved: agent.remove,
      notifyAbilityAdded: ability.add,
      notifyAbilityMoved: ability.update,
      notifyAbilityRemoved: ability.remove,
      notifyConnLineAdded: connectingLine.add,
      notifyConnLineUpdated: connectingLine.update,
      notifyConnLineRemoved: connectingLine.remove,
      notifyTextAdded: text.add,
      notifyTextUpdated: text.update,
      notifyTextRemoved: text.remove,
      notifyImageAdded: image.add,
      notifyImageMoved: image.update,
      notifyImageUpdated: imageUpdated.update,
      notifyImageRemoved: image.remove,
      notifyToolIconAdded: toolIcon.add,
      notifyToolIconMoved: toolIcon.update,
      notifyToolIconRemoved: toolIcon.remove,
    };
  }, [
    notifyChange,
    currentPhaseIndex,
    broadcastAgentAdded,
    broadcastAgentMoved,
    broadcastAgentRemoved,
    broadcastAbilityAdded,
    broadcastAbilityMoved,
    broadcastAbilityRemoved,
    broadcastConnLineAdded,
    broadcastConnLineUpdated,
    broadcastConnLineRemoved,
    broadcastTextAdded,
    broadcastTextUpdated,
    broadcastTextRemoved,
    broadcastImageAdded,
    broadcastImageMoved,
    broadcastImageUpdated,
    broadcastImageRemoved,
    broadcastToolIconAdded,
    broadcastToolIconMoved,
    broadcastToolIconRemoved,
  ]);

  const notifyLineDrawn = useCallback(
    (line: DrawLine) => {
      syncPhaseIfNecessaryRef.current(currentPhaseIndex);
      const chunks = splitDrawLineIntoChunks(line);
      drawLineChunks.current[line.id] = chunks.map((chunk) => chunk.id);

      chunks.forEach((chunk) => {
        enqueueCanvasPatchEntry({
          entity: "drawline",
          action: "add",
          phaseIndex: currentPhaseIndex,
          id: chunk.id,
          payload: chunk,
        });

        if (isConnected) {
          broadcastLineDrawn(chunk, currentPhaseIndex);
        }
      });
    },
    [
      isConnected,
      broadcastLineDrawn,
      currentPhaseIndex,
      enqueueCanvasPatchEntry,
    ],
  );

  const notifyLineRemoved = useCallback(
    (id: string) => {
      syncPhaseIfNecessaryRef.current(currentPhaseIndex);
      const unchunkedId = id.match(/^(.+)-chunk-\d+$/)?.[1] ?? id;
      const chunks = drawLineChunks.current[unchunkedId] ?? [];
      const idsToRemove = new Set<string>([unchunkedId, ...chunks]);

      idsToRemove.forEach((removeId) => {
        enqueueCanvasPatchEntry({
          entity: "drawline",
          action: "remove",
          phaseIndex: currentPhaseIndex,
          id: removeId,
        });

        if (isConnected) {
          broadcastLineRemoved(removeId, currentPhaseIndex);
        }
      });

      delete drawLineChunks.current[unchunkedId];
    },
    [
      isConnected,
      broadcastLineRemoved,
      currentPhaseIndex,
      enqueueCanvasPatchEntry,
    ],
  );

  const notifyFullSync = useCallback(() => {
    void flushCanvasPatch();

    if (isConnected) {
      broadcastStateSync();
    }
  }, [isConnected, broadcastStateSync, flushCanvasPatch]);

  const sendAgentsSettingsUpdate = useMemo(
    () =>
      createSettingsSender({
        entity: "agents_settings",
        payloadKey: "agentsSettings",
        broadcastSettings: broadcastSettingsChanged,
        enqueueCanvasPatchEntry,
        isConnected,
      }),
    [enqueueCanvasPatchEntry, isConnected, broadcastSettingsChanged],
  );

  const notifyAgentsSettingsChanged = useCallback(
    (settings: Partial<IconSettings>) => {
      const updatedSettings = { ...agentsSettings, ...settings };
      updateAgentsSettings(settings);

      sendAgentsSettingsUpdate(updatedSettings, currentPhaseIndex);
    },
    [
      agentsSettings,
      updateAgentsSettings,
      currentPhaseIndex,
      sendAgentsSettingsUpdate,
    ],
  );

  const sendAbilitiesSettingsUpdate = useMemo(
    () =>
      createSettingsSender({
        entity: "abilities_settings",
        payloadKey: "abilitiesSettings",
        broadcastSettings: broadcastSettingsChanged,
        enqueueCanvasPatchEntry,
        isConnected,
      }),
    [enqueueCanvasPatchEntry, isConnected, broadcastSettingsChanged],
  );

  const notifyAbilitiesSettingsChanged = useCallback(
    (settings: Partial<IconSettings>) => {
      const updatedSettings = { ...abilitiesSettings, ...settings };
      updateAbilitiesSettings(settings);

      sendAbilitiesSettingsUpdate(updatedSettings, currentPhaseIndex);
    },
    [
      abilitiesSettings,
      updateAbilitiesSettings,
      currentPhaseIndex,
      sendAbilitiesSettingsUpdate,
    ],
  );

  const notifyMapChanged = useCallback(
    (selectedMap: MapOption, resetAll: boolean = false) => {
      notifyChange({
        entity: "map",
        action: "update",
        payload: {
          id: selectedMap.id,
          text: selectedMap.text,
          textColor: selectedMap.textColor,
        },
        broadcast: () => broadcastMapChanged(selectedMap),
      });

      if (resetAll) {
        enqueueCanvasPatchEntry({
          entity: "canvas",
          action: "reset",
          phaseIndex: currentPhaseIndex,
          payload: { resetAll: true },
        });
      }
    },
    [
      broadcastMapChanged,
      currentPhaseIndex,
      enqueueCanvasPatchEntry,
      notifyChange,
    ],
  );

  const notifySideChanged = useCallback(
    (mapSide: MapSide) => {
      notifyChange({
        entity: "side",
        action: "update",
        payload: { mapSide },
        broadcast: () => broadcastSideChanged(mapSide),
      });
    },
    [broadcastSideChanged, notifyChange],
  );

  const notifyCanvasClear = useCallback(
    (resetAll: boolean = false) => {
      enqueueCanvasPatchEntry({
        entity: "canvas",
        action: resetAll ? "reset" : "clear",
        phaseIndex: currentPhaseIndex,
        payload: resetAll ? { resetAll: true } : undefined,
      });

      if (isConnected) {
        broadcastStateSync();
      }
    },
    [
      currentPhaseIndex,
      enqueueCanvasPatchEntry,
      isConnected,
      broadcastStateSync,
    ],
  );

  const notifyPhaseChanged = useCallback(
    (phaseIndex: number) => {
      enqueueCanvasPatchEntry({
        entity: "phase",
        action: "update",
        phaseIndex,
        payload: { phaseIndex },
      });

      enqueueCanvasPatchEntry({
        entity: "edited_phases",
        action: "update",
        phaseIndex,
        payload: { editedPhases: Array.from(editedPhases) },
      });

      if (isConnected) {
        broadcastPhaseChanged(phaseIndex);
      }
    },
    [enqueueCanvasPatchEntry, editedPhases, isConnected, broadcastPhaseChanged],
  );

  const notifyAllPhasesRotated = useCallback(
    (rotatedPhases: PhaseState[]) => {
      const enqueueUpdated = <T extends { id: string }>(
        entity: string,
        items: T[],
        phaseIndex: number,
      ) => {
        items.forEach((item) => {
          enqueueCanvasPatchEntry({
            entity,
            action: "update",
            phaseIndex,
            id: item.id,
            payload: item as Record<string, unknown>,
          });
        });
      };

      rotatedPhases.forEach((phase, phaseIndex) => {
        if (!editedPhases.has(phaseIndex)) return;

        enqueueUpdated("agent", phase.agentsOnCanvas, phaseIndex);
        enqueueUpdated("ability", phase.abilitiesOnCanvas, phaseIndex);
        enqueueUpdated("text", phase.textsOnCanvas, phaseIndex);
        enqueueUpdated("image", phase.imagesOnCanvas, phaseIndex);

        phase.drawLines.forEach((line) => {
          splitDrawLineIntoChunks(line).forEach((chunk) => {
            enqueueCanvasPatchEntry({
              entity: "drawline",
              action: "add",
              phaseIndex,
              id: chunk.id,
              payload: chunk,
            });
          });
        });

        enqueueUpdated("toolicon", phase.toolIconsOnCanvas, phaseIndex);
      });
    },
    [editedPhases, enqueueCanvasPatchEntry],
  );

  return useMemo(
    () => ({
      isConnected,
      ...entityNotifiers,
      notifyLineDrawn,
      notifyLineRemoved,
      notifyMapChanged,
      notifySideChanged,
      notifyPhaseChanged,
      notifyCanvasClear,
      notifyAgentsSettingsChanged,
      notifyAbilitiesSettingsChanged,
      notifyFullSync,
      notifyAllPhasesRotated,
    }),
    [
      isConnected,
      entityNotifiers,
      notifyLineDrawn,
      notifyLineRemoved,
      notifyMapChanged,
      notifySideChanged,
      notifyPhaseChanged,
      notifyCanvasClear,
      notifyAgentsSettingsChanged,
      notifyAbilitiesSettingsChanged,
      notifyFullSync,
      notifyAllPhasesRotated,
    ],
  );
};

type CollaborativeCanvasContextType = ReturnType<
  typeof useCollaborativeCanvasActions
>;

const CollaborativeCanvasContext = createContext<
  CollaborativeCanvasContextType | undefined
>(undefined);

export const CollaborativeCanvasProvider = ({
  children,
}: {
  children: ReactNode;
}) => {
  const value = useCollaborativeCanvasActions();

  return (
    <CollaborativeCanvasContext.Provider value={value}>
      {children}
    </CollaborativeCanvasContext.Provider>
  );
};

export const useCollaborativeCanvas = () => {
  const context = useContext(CollaborativeCanvasContext);
  if (context === undefined) {
    throw new Error(
      "useCollaborativeCanvas must be used within a CollaborativeCanvasProvider",
    );
  }
  return context;
};
