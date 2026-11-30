import { MAP_SIZE, VIRTUAL_HEIGHT, VIRTUAL_WIDTH } from "@/lib/consts";
import type { PhaseState } from "@/lib/types";

const mapCenterX = (VIRTUAL_WIDTH - MAP_SIZE) / 2 + MAP_SIZE / 2;
const mapCenterY = (VIRTUAL_HEIGHT - MAP_SIZE) / 2 + MAP_SIZE / 2;

export const rotateCanvasPhasesForSideSwap = (
  phases: PhaseState[],
): PhaseState[] =>
  phases.map((phase) => ({
    ...phase,
    agentsOnCanvas: phase.agentsOnCanvas.map((agent) => ({
      ...agent,
      x: 2 * mapCenterX - agent.x,
      y: 2 * mapCenterY - agent.y,
    })),
    abilitiesOnCanvas: phase.abilitiesOnCanvas.map((ability) => ({
      ...ability,
      x: 2 * mapCenterX - ability.x,
      y: 2 * mapCenterY - ability.y,
      currentRotation:
        ability.action === "icon"
          ? ability.currentRotation
          : ((ability.currentRotation || 0) + 180) % 360,
    })),
    textsOnCanvas: phase.textsOnCanvas.map((text) => {
      const cx = text.x + text.width / 2;
      const cy = text.y + text.height / 2;
      const newCx = 2 * mapCenterX - cx;
      const newCy = 2 * mapCenterY - cy;
      return {
        ...text,
        x: newCx - text.width / 2,
        y: newCy - text.height / 2,
      };
    }),
    imagesOnCanvas: phase.imagesOnCanvas.map((image) => {
      const cx = image.x + image.width / 2;
      const cy = image.y + image.height / 2;
      const newCx = 2 * mapCenterX - cx;
      const newCy = 2 * mapCenterY - cy;
      return {
        ...image,
        x: newCx - image.width / 2,
        y: newCy - image.height / 2,
      };
    }),
    drawLines: phase.drawLines.map((line) => ({
      ...line,
      points: line.points.map((point) => ({
        x: 2 * mapCenterX - point.x,
        y: 2 * mapCenterY - point.y,
      })),
    })),
    toolIconsOnCanvas: phase.toolIconsOnCanvas.map((toolIcon) => ({
      ...toolIcon,
      x: 2 * mapCenterX - toolIcon.x,
      y: 2 * mapCenterY - toolIcon.y,
    })),
  }));
