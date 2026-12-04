import {
  getCanvasBackgroundStorageKey,
  isCanvasBackground,
  readCanvasBackground,
  writeCanvasBackground,
} from "@/lib/canvas-background";

describe("canvas background storage", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("builds a namespaced storage key", () => {
    expect(getCanvasBackgroundStorageKey("ABCD123")).toBe(
      "valomapper:canvas-background:ABCD123",
    );
  });

  it("recognises supported backgrounds", () => {
    expect(isCanvasBackground("none")).toBe(true);
    expect(isCanvasBackground("dots")).toBe(true);
    expect(isCanvasBackground("grid")).toBe(true);
    expect(isCanvasBackground("stripes")).toBe(false);
    expect(isCanvasBackground(null)).toBe(false);
  });

  it("defaults to none when nothing is stored", () => {
    expect(readCanvasBackground("ABCD123")).toBe("none");
  });

  it("round-trips a stored background", () => {
    writeCanvasBackground("ABCD123", "grid");

    expect(
      localStorage.getItem(getCanvasBackgroundStorageKey("ABCD123")),
    ).toBe("grid");
    expect(readCanvasBackground("ABCD123")).toBe("grid");
  });

  it("ignores unsupported stored values", () => {
    localStorage.setItem(getCanvasBackgroundStorageKey("ABCD123"), "stripes");

    expect(readCanvasBackground("ABCD123")).toBe("none");
  });

  it("ignores empty lobby codes", () => {
    writeCanvasBackground("", "dots");

    expect(readCanvasBackground("")).toBe("none");
    expect(localStorage.length).toBe(0);
  });

  it("does not throw when storage writes fail", () => {
    const setItem = jest
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(() => {
        throw new Error("quota exceeded");
      });

    expect(() => writeCanvasBackground("ABCD123", "dots")).not.toThrow();

    setItem.mockRestore();
  });

  it("does not throw when storage reads fail", () => {
    const getItem = jest
      .spyOn(Storage.prototype, "getItem")
      .mockImplementation(() => {
        throw new Error("storage disabled");
      });

    expect(readCanvasBackground("ABCD123")).toBe("none");

    getItem.mockRestore();
  });
});
