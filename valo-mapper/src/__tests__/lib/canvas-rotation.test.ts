import { rotateCanvasPhasesForSideSwap } from "@/lib/canvas-rotation";
import type { PhaseState } from "@/lib/types";

const createPhase = (): PhaseState => ({
  agentsOnCanvas: [
    {
      id: "agent-1",
      name: "Jett",
      role: "Duelist",
      isAlly: true,
      x: 100,
      y: 200,
    },
  ],
  abilitiesOnCanvas: [
    {
      id: "ability-1",
      name: "Nova Pulse",
      action: "astra_stun",
      isAlly: true,
      x: 300,
      y: 400,
      currentRotation: 45,
    },
    {
      id: "ability-2",
      name: "Icon",
      action: "icon",
      isAlly: true,
      x: 500,
      y: 600,
      currentRotation: 45,
    },
  ],
  textsOnCanvas: [
    {
      id: "text-1",
      text: "Rotate",
      x: 100,
      y: 200,
      width: 200,
      height: 100,
    },
  ],
  imagesOnCanvas: [
    {
      id: "image-1",
      src: "/image.png",
      x: 300,
      y: 400,
      width: 100,
      height: 50,
    },
  ],
  drawLines: [
    {
      id: "line-1",
      tool: "pencil",
      points: [
        { x: 100, y: 200 },
        { x: 300, y: 400 },
      ],
      color: "#ffffff",
      size: 2,
      isDashed: false,
      isArrowHead: false,
    },
  ],
  connectingLines: [
    {
      id: "conn-1",
      fromId: "agent-1",
      toId: "ability-1",
      strokeColor: "#42EEC7",
      strokeWidth: 2,
    },
  ],
  toolIconsOnCanvas: [
    {
      id: "tool-1",
      name: "spike",
      x: 100,
      y: 200,
      width: 24,
      height: 24,
    },
  ],
});

describe("rotateCanvasPhasesForSideSwap", () => {
  it("reflects every positioned item across the map center", () => {
    const [phase] = rotateCanvasPhasesForSideSwap([createPhase()]);

    expect(phase.agentsOnCanvas[0]).toMatchObject({ x: 2460, y: 1240 });
    expect(phase.textsOnCanvas[0]).toMatchObject({ x: 2260, y: 1140 });
    expect(phase.imagesOnCanvas[0]).toMatchObject({ x: 2160, y: 990 });
    expect(phase.toolIconsOnCanvas[0]).toMatchObject({ x: 2460, y: 1240 });
    expect(phase.drawLines[0].points).toEqual([
      { x: 2460, y: 1240 },
      { x: 2260, y: 1040 },
    ]);
  });

  it("flips ability rotation but leaves icon abilities untouched", () => {
    const [phase] = rotateCanvasPhasesForSideSwap([createPhase()]);

    expect(phase.abilitiesOnCanvas[0]).toMatchObject({
      x: 2260,
      y: 1040,
      currentRotation: 225,
    });
    expect(phase.abilitiesOnCanvas[1]).toMatchObject({
      x: 2060,
      y: 840,
      currentRotation: 45,
    });
  });

  it("keeps unpositioned phase fields unchanged", () => {
    const phase = createPhase();

    const [rotated] = rotateCanvasPhasesForSideSwap([phase]);

    expect(rotated.connectingLines).toBe(phase.connectingLines);
    expect(phase.agentsOnCanvas[0]).toMatchObject({ x: 100, y: 200 });
  });
});
