import {
  type CanvasItemCollections,
  getCanvasItemInstance,
  getCanvasItemTypeById,
} from "@/lib/canvas-selection";
import { getAttachedToolIconIds } from "@/lib/tool-icon";
import {
  getAttachedVisionConeIds,
  isVisionConeAction,
} from "@/lib/vision-cone-utils";
import type { CanvasSelectionItem, ConnectingLine } from "@/lib/types";
import type { Dispatch, SetStateAction } from "react";

export type CanvasRemovalPlan = {
  agentIds: Set<string>;
  abilityIds: Set<string>;
  textIds: Set<string>;
  imageIds: Set<string>;
  toolIconIds: Set<string>;
  lineIds: Set<string>;
};

const createRemovalPlan = (): CanvasRemovalPlan => ({
  agentIds: new Set(),
  abilityIds: new Set(),
  textIds: new Set(),
  imageIds: new Set(),
  toolIconIds: new Set(),
  lineIds: new Set(),
});

export const collectCanvasRemovals = ({
  targets,
  collections,
  connectingLines,
}: {
  targets: CanvasSelectionItem[];
  collections: CanvasItemCollections;
  connectingLines: ConnectingLine[];
}): CanvasRemovalPlan => {
  const removals = createRemovalPlan();
  if (targets.length === 0) return removals;

  const queue: CanvasSelectionItem[] = [];
  const visited = new Set<string>();

  const enqueue = (target: CanvasSelectionItem) => {
    const key = `${target.type}:${target.id}`;
    if (visited.has(key)) return;
    visited.add(key);
    queue.push(target);
  };

  const enqueueById = (id: string) => {
    const type = getCanvasItemTypeById(id, collections);
    if (type) enqueue({ id, type });
  };

  const enqueueAttachedVisionCones = (hostId: string) => {
    getAttachedVisionConeIds(collections.abilitiesOnCanvas, hostId).forEach(
      (id) => removals.abilityIds.add(id),
    );
  };

  const enqueueConnectedLine = (endpointId: string) => {
    const connectedLine = connectingLines.find(
      (line) => line.fromId === endpointId || line.toId === endpointId,
    );
    if (!connectedLine) return;

    removals.lineIds.add(connectedLine.id);
    enqueueById(
      connectedLine.fromId === endpointId
        ? connectedLine.toId
        : connectedLine.fromId,
    );
  };

  targets.forEach(enqueue);

  while (queue.length > 0) {
    const target = queue.shift();
    if (!target) continue;

    const entry = getCanvasItemInstance(collections, target);
    if (!entry) continue;

    switch (entry.type) {
      case "agent": {
        removals.agentIds.add(entry.item.id);
        enqueueAttachedVisionCones(entry.item.id);
        getAttachedToolIconIds(
          collections.toolIconsOnCanvas,
          entry.item.id,
        ).forEach((id) => removals.toolIconIds.add(id));
        enqueueConnectedLine(entry.item.id);
        break;
      }
      case "ability": {
        const ability = entry.item;
        if (isVisionConeAction(ability.action) && ability.attachedToId) {
          enqueueById(ability.attachedToId);
          break;
        }

        removals.abilityIds.add(ability.id);
        enqueueAttachedVisionCones(ability.id);
        enqueueConnectedLine(ability.id);
        break;
      }
      case "text":
        removals.textIds.add(entry.item.id);
        break;
      case "image":
        removals.imageIds.add(entry.item.id);
        break;
      case "tool":
        removals.toolIconIds.add(entry.item.id);
        enqueueAttachedVisionCones(entry.item.id);
        break;
    }
  }

  return removals;
};

export const hasCanvasEntityRemovals = (removals: CanvasRemovalPlan) =>
  removals.agentIds.size > 0 ||
  removals.abilityIds.size > 0 ||
  removals.textIds.size > 0 ||
  removals.imageIds.size > 0 ||
  removals.toolIconIds.size > 0;

export const isCanvasItemRemoved = (
  removals: CanvasRemovalPlan,
  id: string,
) =>
  removals.agentIds.has(id) ||
  removals.abilityIds.has(id) ||
  removals.textIds.has(id) ||
  removals.imageIds.has(id) ||
  removals.toolIconIds.has(id);

export const removeCanvasItemsById = <T extends { id: string }>(
  ids: Set<string>,
  setItems: Dispatch<SetStateAction<T[]>>,
  notifyRemoved: (id: string) => void,
) => {
  if (ids.size === 0) return;

  setItems((previous) => previous.filter((item) => !ids.has(item.id)));
  ids.forEach((id) => notifyRemoved(id));
};
