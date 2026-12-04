import {
  doLinesIntersect,
  doesEraserIntersect,
  getIntersectingLines,
} from "@/lib/geometry";
import type { DrawLine } from "@/lib/types";

const createStroke = (overrides: Partial<DrawLine> = {}): DrawLine => ({
  id: "stroke-1",
  tool: "pencil",
  points: [
    { x: 0, y: 0 },
    { x: 10, y: 0 },
  ],
  color: "#fff",
  size: 4,
  isDashed: false,
  isArrowHead: false,
  shape: "freehand",
  ...overrides,
});

describe("doLinesIntersect", () => {
  it("detects crossing segments", () => {
    expect(
      doLinesIntersect(
        { x: 0, y: 0 },
        { x: 10, y: 10 },
        { x: 0, y: 10 },
        { x: 10, y: 0 },
      ),
    ).toBe(true);
  });

  it("detects a segment touching another endpoint", () => {
    expect(
      doLinesIntersect(
        { x: 0, y: 0 },
        { x: 10, y: 10 },
        { x: 10, y: 10 },
        { x: 20, y: 0 },
      ),
    ).toBe(true);
  });

  it("returns false when segments do not overlap", () => {
    expect(
      doLinesIntersect(
        { x: 0, y: 0 },
        { x: 10, y: 0 },
        { x: 0, y: 5 },
        { x: 10, y: 5 },
      ),
    ).toBe(false);
  });

  it("returns false for parallel segments", () => {
    expect(
      doLinesIntersect(
        { x: 0, y: 0 },
        { x: 10, y: 0 },
        { x: 0, y: 1 },
        { x: 10, y: 1 },
      ),
    ).toBe(false);
  });

  it("returns false for collinear segments", () => {
    expect(
      doLinesIntersect(
        { x: 0, y: 0 },
        { x: 10, y: 0 },
        { x: 5, y: 0 },
        { x: 15, y: 0 },
      ),
    ).toBe(false);
  });
});

describe("doesEraserIntersect", () => {
  it("detects a freehand stroke crossing the eraser path", () => {
    const stroke = createStroke();

    expect(
      doesEraserIntersect(
        [
          { x: 5, y: -5 },
          { x: 5, y: 5 },
        ],
        [stroke],
      ),
    ).toBe(true);
  });

  it("returns false when the eraser path misses every stroke", () => {
    const stroke = createStroke();

    expect(
      doesEraserIntersect(
        [
          { x: 50, y: 50 },
          { x: 60, y: 50 },
        ],
        [stroke],
      ),
    ).toBe(false);
  });

  it("detects a rectangle outline intersection", () => {
    const rectangle = createStroke({
      shape: "rectangle",
      points: [
        { x: 0, y: 0 },
        { x: 100, y: 100 },
      ],
    });

    expect(
      doesEraserIntersect(
        [
          { x: -10, y: 50 },
          { x: 110, y: 50 },
        ],
        [rectangle],
      ),
    ).toBe(true);
  });

  it("does not delete a rectangle when the eraser stays inside it", () => {
    const rectangle = createStroke({
      shape: "rectangle",
      points: [
        { x: 0, y: 0 },
        { x: 100, y: 100 },
      ],
    });

    expect(
      doesEraserIntersect(
        [
          { x: 20, y: 20 },
          { x: 80, y: 80 },
        ],
        [rectangle],
      ),
    ).toBe(false);
  });

  it("detects a circle outline intersection", () => {
    const circle = createStroke({
      shape: "circle",
      points: [
        { x: 0, y: 0 },
        { x: 100, y: 100 },
      ],
      size: 2,
    });

    expect(
      doesEraserIntersect(
        [
          { x: 50, y: -10 },
          { x: 50, y: 110 },
        ],
        [circle],
      ),
    ).toBe(true);
  });

  it("returns false when the eraser path misses a circle", () => {
    const circle = createStroke({
      shape: "circle",
      points: [
        { x: 0, y: 0 },
        { x: 100, y: 100 },
      ],
      size: 2,
    });

    expect(
      doesEraserIntersect(
        [
          { x: 200, y: 200 },
          { x: 300, y: 300 },
        ],
        [circle],
      ),
    ).toBe(false);
  });

  it("ignores eraser strokes and strokes without a segment", () => {
    const eraserStroke = createStroke({ id: "eraser-1", tool: "eraser" });
    const singlePoint = createStroke({ id: "point", points: [{ x: 5, y: 5 }] });

    expect(
      doesEraserIntersect(
        [
          { x: 0, y: 0 },
          { x: 100, y: 100 },
        ],
        [eraserStroke, singlePoint],
      ),
    ).toBe(false);
  });

  it("detects an intersection in any of several strokes", () => {
    const distant = createStroke({
      id: "distant",
      points: [
        { x: 100, y: 100 },
        { x: 200, y: 100 },
      ],
    });
    const crossing = createStroke({
      id: "crossing",
      points: [
        { x: 0, y: 50 },
        { x: 100, y: 50 },
      ],
    });

    expect(
      doesEraserIntersect(
        [
          { x: 50, y: 0 },
          { x: 50, y: 100 },
        ],
        [distant, crossing],
      ),
    ).toBe(true);
  });
});

describe("getIntersectingLines", () => {
  it("returns original indices and skips eraser strokes", () => {
    const eraserStroke = createStroke({ id: "eraser", tool: "eraser" });
    const crossing = createStroke({
      id: "crossing",
      points: [
        { x: 0, y: 50 },
        { x: 100, y: 50 },
      ],
    });
    const distant = createStroke({
      id: "distant",
      points: [
        { x: 0, y: 200 },
        { x: 100, y: 200 },
      ],
    });
    const rectangle = createStroke({
      id: "rectangle",
      shape: "rectangle",
      points: [
        { x: 200, y: 0 },
        { x: 300, y: 100 },
      ],
    });
    const farCircle = createStroke({
      id: "circle",
      shape: "circle",
      points: [
        { x: 500, y: 500 },
        { x: 600, y: 600 },
      ],
    });

    const indices = getIntersectingLines(
      [
        { x: 50, y: 0 },
        { x: 50, y: 100 },
        { x: 240, y: -10 },
        { x: 240, y: 110 },
      ],
      [eraserStroke, crossing, distant, rectangle, farCircle],
    );

    expect(indices).toEqual([1, 3]);
  });

  it("returns an empty array when nothing intersects", () => {
    expect(
      getIntersectingLines(
        [
          { x: 50, y: 50 },
          { x: 60, y: 60 },
        ],
        [createStroke()],
      ),
    ).toEqual([]);
  });

  it("returns an empty array when there are no strokes", () => {
    expect(
      getIntersectingLines(
        [
          { x: 0, y: 0 },
          { x: 1, y: 1 },
        ],
        [],
      ),
    ).toEqual([]);
  });

  it("detects a circle hit by the eraser path", () => {
    const circle = createStroke({
      id: "circle",
      shape: "circle",
      points: [
        { x: 0, y: 0 },
        { x: 100, y: 100 },
      ],
      size: 2,
    });

    expect(
      getIntersectingLines(
        [
          { x: 50, y: -10 },
          { x: 50, y: 110 },
        ],
        [circle],
      ),
    ).toEqual([0]);
  });
});
