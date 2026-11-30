import type { Stage } from "konva/lib/Stage";

export interface MapStageHandle {
  stage: Stage | null;
  handleDragMove: () => void;
}
