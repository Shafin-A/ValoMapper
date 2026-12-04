import { loadVisionMask } from "@/lib/vision-mask-loader";

type FakeContext = {
  drawImage: jest.Mock;
  getImageData: jest.Mock;
};

type FakeCanvas = {
  width: number;
  height: number;
  getContext: jest.Mock;
};

const createCanvas = (pixels: Uint8ClampedArray): FakeCanvas => {
  const context: FakeContext = {
    drawImage: jest.fn(),
    getImageData: jest.fn(() => ({ data: pixels })),
  };

  return {
    width: 0,
    height: 0,
    getContext: jest.fn(() => context),
  };
};

const errorCanvas = (): FakeCanvas => ({
  width: 0,
  height: 0,
  getContext: jest.fn(() => null),
});

const maskPixels = new Uint8ClampedArray([255, 0, 0, 255, 0, 255, 0, 255]);
const regionPixels = new Uint8ClampedArray([0, 0, 5, 255, 128, 0, 7, 255]);

const originalImage = global.Image;
const originalCreateElement = document.createElement.bind(document);

let canvasQueue: FakeCanvas[] = [];
let imageBehaviors: Map<string, "load" | "error">;
let imageSizes: Map<string, { width: number; height: number }>;
let createdImages: string[] = [];

class MockImage {
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  naturalWidth = 0;
  naturalHeight = 0;

  constructor() {
    createdImages.push("");
  }

  set src(value: string) {
    const size = imageSizes.get(value) ?? { width: 2, height: 1 };
    this.naturalWidth = size.width;
    this.naturalHeight = size.height;
    createdImages[createdImages.length - 1] = value;

    const behavior = imageBehaviors.get(value) ?? "load";
    if (behavior === "error") {
      this.onerror?.();
    } else {
      this.onload?.();
    }
  }
}

const useCanvases = (...canvases: FakeCanvas[]) => {
  canvasQueue = canvases;
  jest.spyOn(document, "createElement").mockImplementation(((tagName: string) => {
    if (tagName === "canvas") {
      const canvas = canvasQueue.shift();
      if (!canvas) throw new Error("Unexpected canvas creation");
      return canvas;
    }
    return originalCreateElement(tagName);
  }) as typeof document.createElement);
};

describe("loadVisionMask", () => {
  beforeEach(() => {
    canvasQueue = [];
    imageBehaviors = new Map();
    imageSizes = new Map();
    createdImages = [];
    global.Image = MockImage as unknown as typeof Image;

    jest.spyOn(document, "createElement").mockImplementation(((tagName: string) => {
      if (tagName === "canvas") {
        const canvas = canvasQueue.shift();
        if (!canvas) throw new Error("Unexpected canvas creation");
        return canvas;
      }
      return originalCreateElement(tagName);
    }) as typeof document.createElement);
  });

  afterEach(() => {
    global.Image = originalImage;
    jest.restoreAllMocks();
  });

  it("decodes vision bits and signed region tags", async () => {
    useCanvases(createCanvas(maskPixels), createCanvas(regionPixels));
    imageSizes.set("/vision-masks/ascent.png", { width: 2, height: 1 });
    imageSizes.set("/vision-regions/ascent.png", { width: 2, height: 1 });

    const mask = await loadVisionMask("/vision-masks/ascent.png");

    expect(mask.width).toBe(2);
    expect(mask.height).toBe(1);
    expect(Array.from(mask.pixels)).toEqual([1, 2]);
    expect(Array.from(mask.enclosedRegionTags ?? [])).toEqual([5, -7]);
    expect(createdImages).toEqual([
      "/vision-masks/ascent.png",
      "/vision-regions/ascent.png",
    ]);
  });

  it("returns the same promise while a mask is loading", async () => {
    useCanvases(createCanvas(maskPixels), createCanvas(regionPixels));

    const first = loadVisionMask("/vision-masks/cached.png");
    const second = loadVisionMask("/vision-masks/cached.png");

    expect(first).toBe(second);
    await expect(first).resolves.toMatchObject({ width: 2, height: 1 });
  });

  it("rejects when a mask image cannot be loaded", async () => {
    imageBehaviors.set("/vision-masks/missing.png", "error");

    await expect(loadVisionMask("/vision-masks/missing.png")).rejects.toThrow(
      "Could not load /vision-masks/missing.png.",
    );
  });

  it("retries after a failed load instead of caching the failure", async () => {
    imageBehaviors.set("/vision-masks/retry.png", "error");

    await expect(loadVisionMask("/vision-masks/retry.png")).rejects.toThrow();

    imageBehaviors.set("/vision-masks/retry.png", "load");
    useCanvases(createCanvas(maskPixels), createCanvas(regionPixels));

    await expect(loadVisionMask("/vision-masks/retry.png")).resolves.toMatchObject({
      width: 2,
      height: 1,
    });
  });

  it("rejects when the mask canvas context is unavailable", async () => {
    useCanvases(errorCanvas());

    await expect(loadVisionMask("/vision-masks/no-context.png")).rejects.toThrow(
      "Could not read the map vision mask.",
    );
  });

  it("rejects when the region canvas context is unavailable", async () => {
    useCanvases(createCanvas(maskPixels), errorCanvas());

    await expect(loadVisionMask("/vision-masks/no-region-context.png")).rejects.toThrow(
      "Could not read the map vision regions.",
    );
  });

  it("rejects when the region dimensions do not match", async () => {
    useCanvases(createCanvas(maskPixels), createCanvas(regionPixels));
    imageSizes.set("/vision-masks/mismatch.png", { width: 2, height: 1 });
    imageSizes.set("/vision-regions/mismatch.png", { width: 1, height: 1 });

    await expect(loadVisionMask("/vision-masks/mismatch.png")).rejects.toThrow(
      "Map vision mask region dimensions do not match.",
    );
  });
});
