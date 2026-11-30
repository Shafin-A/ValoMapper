import {
  useCanvasActions,
  useCanvasEntityActions,
  useCanvasSelectionState,
} from "@/contexts/canvas-context";
import { useSettings } from "@/contexts/settings-context";
import { useCollaborativeCanvas } from "@/hooks/use-collaborative-canvas";
import type { CanvasItemCollections } from "@/lib/canvas-selection";
import {
  collectCanvasRemovals,
  hasCanvasEntityRemovals,
  isCanvasItemRemoved,
  removeCanvasItemsById,
} from "@/lib/canvas-removal";
import type { CanvasItemInstance, CanvasSelectionItem } from "@/lib/types";
import {
  canAttachToolIcon,
  findToolIconAttachmentTarget,
  getToolIconAttachmentPosition,
} from "@/lib/tool-icon";
import {
  applyVisionConeAttachment,
  canAttachVisionCone,
  findVisionConeAttachmentTarget,
} from "@/lib/vision-cone-utils";
import { useCallback } from "react";

export type CanvasItemMove = {
  entry: CanvasItemInstance;
  x: number;
  y: number;
};

const applyMoves = <T extends { id: string }>(
  items: T[],
  movesById: Map<string, CanvasItemMove>,
  movedIds: Set<string>,
): T[] =>
  items.map((item) => {
    const move = movesById.get(item.id);
    if (!move) return item;

    movedIds.add(item.id);
    return { ...item, x: move.x, y: move.y };
  });

const notifyMovedItems = <T extends { id: string }>(
  items: T[],
  movedIds: Set<string>,
  notifyMoved: (item: T) => void,
) => {
  items.forEach((item) => {
    if (movedIds.has(item.id)) notifyMoved(item);
  });
};

export const useCanvasItemActions = () => {
  const { getLatestEntities } = useCanvasActions();
  const {
    setAgentsOnCanvas,
    setAbilitiesOnCanvas,
    setTextsOnCanvas,
    setImagesOnCanvas,
    setToolIconsOnCanvas,
    setConnectingLines,
  } = useCanvasEntityActions();
  const { setSelectedCanvasItems } = useCanvasSelectionState();
  const { agentsSettings, abilitiesSettings } = useSettings();
  const {
    notifyAgentMoved,
    notifyAgentRemoved,
    notifyAbilityMoved,
    notifyAbilityRemoved,
    notifyTextUpdated,
    notifyTextRemoved,
    notifyImageMoved,
    notifyImageRemoved,
    notifyToolIconMoved,
    notifyToolIconRemoved,
    notifyConnLineRemoved,
  } = useCollaborativeCanvas();

  const deleteItems = useCallback(
    (targets: CanvasSelectionItem[]) => {
      if (targets.length === 0) return;

      const {
        agentsOnCanvas,
        abilitiesOnCanvas,
        textsOnCanvas,
        imagesOnCanvas,
        toolIconsOnCanvas,
        connectingLines,
      } = getLatestEntities();

      const currentCollections: CanvasItemCollections = {
        agentsOnCanvas,
        abilitiesOnCanvas,
        textsOnCanvas,
        imagesOnCanvas,
        toolIconsOnCanvas,
      };

      const removals = collectCanvasRemovals({
        targets,
        collections: currentCollections,
        connectingLines,
      });

      if (!hasCanvasEntityRemovals(removals)) {
        return;
      }

      removeCanvasItemsById(
        removals.agentIds,
        setAgentsOnCanvas,
        notifyAgentRemoved,
      );
      removeCanvasItemsById(
        removals.abilityIds,
        setAbilitiesOnCanvas,
        notifyAbilityRemoved,
      );
      removeCanvasItemsById(
        removals.textIds,
        setTextsOnCanvas,
        notifyTextRemoved,
      );
      removeCanvasItemsById(
        removals.imageIds,
        setImagesOnCanvas,
        notifyImageRemoved,
      );
      removeCanvasItemsById(
        removals.toolIconIds,
        setToolIconsOnCanvas,
        notifyToolIconRemoved,
      );
      removeCanvasItemsById(
        removals.lineIds,
        setConnectingLines,
        notifyConnLineRemoved,
      );

      setSelectedCanvasItems((previous) =>
        previous.filter(
          (selection) => !isCanvasItemRemoved(removals, selection.id),
        ),
      );
    },
    [
      getLatestEntities,
      notifyAbilityRemoved,
      notifyAgentRemoved,
      notifyConnLineRemoved,
      notifyImageRemoved,
      notifyTextRemoved,
      notifyToolIconRemoved,
      setAbilitiesOnCanvas,
      setAgentsOnCanvas,
      setConnectingLines,
      setImagesOnCanvas,
      setSelectedCanvasItems,
      setTextsOnCanvas,
      setToolIconsOnCanvas,
    ],
  );

  const moveItems = useCallback(
    (moves: CanvasItemMove[]) => {
      if (moves.length === 0) return;

      const {
        agentsOnCanvas,
        abilitiesOnCanvas,
        textsOnCanvas,
        imagesOnCanvas,
        toolIconsOnCanvas,
      } = getLatestEntities();

      const moveById = new Map(
        moves.map((move) => [move.entry.item.id, move]),
      );

      const movedAgentIds = new Set<string>();
      const movedAbilityIds = new Set<string>();
      const movedTextIds = new Set<string>();
      const movedImageIds = new Set<string>();
      const movedToolIconIds = new Set<string>();

      const nextAgents = applyMoves(
        agentsOnCanvas,
        moveById,
        movedAgentIds,
      );
      let nextAbilities = applyMoves(
        abilitiesOnCanvas,
        moveById,
        movedAbilityIds,
      );
      const nextTexts = applyMoves(textsOnCanvas, moveById, movedTextIds);
      const nextImages = applyMoves(imagesOnCanvas, moveById, movedImageIds);
      let nextToolIcons = applyMoves(
        toolIconsOnCanvas,
        moveById,
        movedToolIconIds,
      );

      const updatedToolIcons = new Map<
        string,
        (typeof toolIconsOnCanvas)[number]
      >();
      const removedAbilityIds = new Set<string>();

      nextToolIcons = nextToolIcons.map((toolIcon) => {
        if (!movedToolIconIds.has(toolIcon.id)) return toolIcon;

        if (canAttachToolIcon(toolIcon)) {
          const attachmentHost = findToolIconAttachmentTarget({
            point: { x: toolIcon.x, y: toolIcon.y },
            agentsOnCanvas: nextAgents,
            agentsSettings,
            excludeId: toolIcon.id,
          });
          const nextPosition = attachmentHost
            ? getToolIconAttachmentPosition(
                toolIcon,
                attachmentHost.x,
                attachmentHost.y,
                agentsSettings,
              )
            : { x: toolIcon.x, y: toolIcon.y };

          const updated = {
            ...toolIcon,
            x: nextPosition.x,
            y: nextPosition.y,
            attachedToId: attachmentHost?.id,
          };
          updatedToolIcons.set(updated.id, updated);
          return updated;
        }

        if (toolIcon.attachedToId) {
          const updated = { ...toolIcon, attachedToId: undefined };
          updatedToolIcons.set(updated.id, updated);
          return updated;
        }

        updatedToolIcons.set(toolIcon.id, toolIcon);
        return toolIcon;
      });

      for (const agent of nextAgents) {
        if (!movedAgentIds.has(agent.id)) continue;

        nextToolIcons = nextToolIcons.map((toolIcon) => {
          if (toolIcon.attachedToId !== agent.id) return toolIcon;
          if (movedToolIconIds.has(toolIcon.id)) return toolIcon;

          const nextPosition = getToolIconAttachmentPosition(
            toolIcon,
            agent.x,
            agent.y,
            agentsSettings,
          );
          const updated = { ...toolIcon, ...nextPosition };
          updatedToolIcons.set(updated.id, updated);
          return updated;
        });
      }

      let workingAbilities = nextAbilities;
      for (const ability of nextAbilities) {
        if (!movedAbilityIds.has(ability.id)) continue;
        if (!canAttachVisionCone(ability)) continue;

        const attachmentTarget = findVisionConeAttachmentTarget({
          point: { x: ability.x, y: ability.y },
          agentsOnCanvas: nextAgents,
          abilitiesOnCanvas: workingAbilities,
          toolIconsOnCanvas: nextToolIcons,
          agentsSettings,
          abilitiesSettings,
          excludeId: ability.id,
        });

        const updatedAbility = {
          ...ability,
          x: attachmentTarget?.x ?? ability.x,
          y: attachmentTarget?.y ?? ability.y,
          attachedToId: attachmentTarget?.id,
        };

        const { nextAbilitiesOnCanvas, removedAbilityIds: removedIds } =
          applyVisionConeAttachment({
            abilitiesOnCanvas: workingAbilities,
            previousAbilityId: ability.id,
            nextAbility: updatedAbility,
          });

        workingAbilities = nextAbilitiesOnCanvas;
        removedIds.forEach((id) => removedAbilityIds.add(id));
      }
      nextAbilities = workingAbilities;

      setAgentsOnCanvas(nextAgents);
      setAbilitiesOnCanvas(nextAbilities);
      setTextsOnCanvas(nextTexts);
      setImagesOnCanvas(nextImages);
      setToolIconsOnCanvas(nextToolIcons);

      removedAbilityIds.forEach((id) => {
        movedAbilityIds.delete(id);
        notifyAbilityRemoved(id);
      });

      notifyMovedItems(nextAgents, movedAgentIds, notifyAgentMoved);
      notifyMovedItems(nextAbilities, movedAbilityIds, notifyAbilityMoved);
      notifyMovedItems(nextTexts, movedTextIds, notifyTextUpdated);
      notifyMovedItems(nextImages, movedImageIds, notifyImageMoved);

      updatedToolIcons.forEach((toolIcon) => {
        notifyToolIconMoved(toolIcon);
      });
    },
    [
      abilitiesSettings,
      agentsSettings,
      getLatestEntities,
      notifyAbilityMoved,
      notifyAbilityRemoved,
      notifyAgentMoved,
      notifyImageMoved,
      notifyTextUpdated,
      notifyToolIconMoved,
      setAbilitiesOnCanvas,
      setAgentsOnCanvas,
      setImagesOnCanvas,
      setTextsOnCanvas,
      setToolIconsOnCanvas,
    ],
  );

  return { deleteItems, moveItems };
};
