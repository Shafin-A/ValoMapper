import { renderHook, waitFor } from "@testing-library/react";
import { useGrayImage } from "@/hooks/use-gray-image";

type FakeContext = {
  drawImage: jest.Mock;
  getImageData: jest.Mock;
  putImageData: jest.Mock;
  clearRect: jest.Mock;
  filter: string;
};

type FakeCanvas = {
  width: number;
  height: number;
  getContext: jest.Mock;
};

const createContext = (pixels: Uint8ClampedArray): FakeContext => ({
  drawImage: jest.fn(),
  getImageData: jest.fn(() => ({ data: pixels })),
  putImageData: jest.fn(),
  clearRect: jest.fn(),
  filter: "",
});

const createCanvas = (context: FakeContext | null): FakeCanvas => ({
  width: 0,
  height: 0,
  getContext: jest.fn(() => context),
});

const createImage = (): HTMLImageElement =>
  ({ naturalWidth: 2, naturalHeight: 1 }) as HTMLImageElement;

describe("useGrayImage", () => {
  const originalCreateElement = document.createElement.bind(document);
  let canvases: FakeCanvas[] = [];

  beforeEach(() => {
    canvases = [];
    jest.spyOn(document, "createElement").mockImplementation(((
      tagName: string,
    ) => {
      if (tagName === "canvas") {
        const canvas = createCanvas(null);
        canvases.push(canvas);
        return canvas;
      }
      return originalCreateElement(tagName);
    }) as typeof document.createElement);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("returns undefined when there is no image", () => {
    const { result } = renderHook(() => useGrayImage(undefined, true));

    expect(result.current).toBeUndefined();
    expect(canvases).toHaveLength(0);
  });

  it("returns the original image when graying is disabled", () => {
    const image = createImage();
    const { result } = renderHook(() => useGrayImage(image, false));

    expect(result.current).toBe(image);
    expect(canvases).toHaveLength(0);
  });

  it("converts pixels to grayscale", async () => {
    const pixels = new Uint8ClampedArray([
      100, 150, 200, 255, 10, 20, 30, 255,
    ]);
    const context = createContext(pixels);
    jest.spyOn(document, "createElement").mockImplementation(((
      tagName: string,
    ) => {
      if (tagName === "canvas") {
        const canvas = createCanvas(context);
        canvases.push(canvas);
        return canvas;
      }
      return originalCreateElement(tagName);
    }) as typeof document.createElement);
    const image = createImage();
    const { result } = renderHook(() => useGrayImage(image, true));

    await waitFor(() => {
      expect(result.current).toBe(canvases[0]);
    });

    expect(canvases[0].width).toBe(2);
    expect(canvases[0].height).toBe(1);
    expect(context.drawImage).toHaveBeenCalledWith(image, 0, 0);
    expect(context.putImageData).toHaveBeenCalledTimes(1);

    expect(pixels[0]).toBe(141);
    expect(pixels[1]).toBe(141);
    expect(pixels[2]).toBe(141);
    expect(pixels[3]).toBe(255);
    expect(pixels[4]).toBe(18);
    expect(pixels[5]).toBe(18);
    expect(pixels[6]).toBe(18);
  });

  it("falls back to the native grayscale filter when the canvas is tainted", async () => {
    const context = createContext(new Uint8ClampedArray(8));
    context.getImageData.mockImplementation(() => {
      throw new Error("tainted canvas");
    });
    jest.spyOn(document, "createElement").mockImplementation(((
      tagName: string,
    ) => {
      if (tagName === "canvas") {
        const canvas = createCanvas(context);
        canvases.push(canvas);
        return canvas;
      }
      return originalCreateElement(tagName);
    }) as typeof document.createElement);
    const image = createImage();
    const { result } = renderHook(() => useGrayImage(image, true));

    await waitFor(() => {
      expect(result.current).toBe(canvases[0]);
    });

    expect(context.clearRect).toHaveBeenCalledWith(0, 0, 2, 1);
    expect(context.filter).toBe("grayscale(1)");
    expect(context.drawImage).toHaveBeenCalledTimes(2);
  });

  it("returns undefined when no 2D context is available", async () => {
    const { result } = renderHook(() => useGrayImage(createImage(), true));

    await waitFor(() => {
      expect(canvases).toHaveLength(1);
    });

    expect(result.current).toBeUndefined();
  });
});
