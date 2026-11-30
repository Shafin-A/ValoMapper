import {
  collectCanvasRemovals,
  isCanvasItemRemoved,
  removeCanvasItemsById,
} from "@/lib/canvas-removal";
import type {
  AbilityCanvas,
  AgentCanvas,
  CanvasSelectionItem,
  ConnectingLine,
  ImageCanvas,
  TextCanvas,
  ToolIconCanvas,
} from "@/lib/types";
import type { Dispatch, SetStateAction } from "react";
import { useCallback } from "react";
import type {
  CanvasContextMenuNotifications,
  CanvasContextMenuSession,
} from "./canvas-context-menu-types";

type DeleteNotifications = Pick<
  CanvasContextMenuNotifications,
  | "notifyAgentRemoved"
  | "notifyAbilityRemoved"
  | "notifyTextRemoved"
  | "notifyImageRemoved"
  | "notifyToolIconRemoved"
  | "notifyConnLineRemoved"
>;

interface UseCanvasContextMenuDeleteOptions extends DeleteNotifications {
  session: CanvasContextMenuSession;
  setAgentsOnCanvas: Dispatch<SetStateAction<AgentCanvas[]>>;
  setAbilitiesOnCanvas: Dispatch<SetStateAction<AbilityCanvas[]>>;
  setTextsOnCanvas: Dispatch<SetStateAction<TextCanvas[]>>;
  setImagesOnCanvas: Dispatch<SetStateAction<ImageCanvas[]>>;
  setToolIconsOnCanvas: Dispatch<SetStateAction<ToolIconCanvas[]>>;
  setConnectingLines: Dispatch<SetStateAction<ConnectingLine[]>>;
  setSelectedCanvasItems: Dispatch<SetStateAction<CanvasSelectionItem[]>>;
}

export const useCanvasContextMenuDelete = ({
  session,
  setAgentsOnCanvas,
  setAbilitiesOnCanvas,
  setTextsOnCanvas,
  setImagesOnCanvas,
  setToolIconsOnCanvas,
  setConnectingLines,
  setSelectedCanvasItems,
  notifyAgentRemoved,
  notifyAbilityRemoved,
  notifyTextRemoved,
  notifyImageRemoved,
  notifyToolIconRemoved,
  notifyConnLineRemoved,
}: UseCanvasContextMenuDeleteOptions) => {
  const { contextMenu, getEntities, getCollections, closeContextMenu } = session;

  const deleteTargetItems = useCallback(
    (targets: CanvasSelectionItem[]) => {
      if (targets.length === 0) return;

      const collections = getCollections();
      const { connectingLines } = getEntities();
      const removals = collectCanvasRemovals({
        targets,
        collections,
        connectingLines,
      });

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
      getCollections,
      getEntities,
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

  const handleDelete = useCallback(() => {
    if (!contextMenu.open) return;

    deleteTargetItems(contextMenu.targetItems);
    closeContextMenu();
  }, [contextMenu, closeContextMenu, deleteTargetItems]);

  return { handleDelete, deleteTargetItems };
};
