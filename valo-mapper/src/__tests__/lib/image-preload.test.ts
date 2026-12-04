import { preloadImages, preloadImagesWithTimeout } from "@/lib/image-preload";

type MockImageInstance = {
  onload: (() => void) | null;
  onerror: (() => void) | null;
  complete: boolean;
  src: string;
};

class MockImage {
  static instances: MockImageInstance[] = [];

  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  complete = false;
  private _src = "";

  constructor() {
    MockImage.instances.push(this);
  }

  set src(value: string) {
    this._src = value;
    if (value.includes("complete")) {
      this.complete = true;
    }
  }

  get src() {
    return this._src;
  }
}

const originalImage = global.Image;

const finishLastImage = (event: "onload" | "onerror" = "onload") => {
  const instance = MockImage.instances.at(-1);
  if (!instance) throw new Error("No image was created");
  instance[event]?.();
};

describe("image preloading", () => {
  beforeEach(() => {
    MockImage.instances = [];
    global.Image = MockImage as unknown as typeof Image;
  });

  afterEach(() => {
    global.Image = originalImage;
  });

  it("resolves immediately when there is nothing to load", async () => {
    await preloadImages([]);

    expect(MockImage.instances).toHaveLength(0);
  });

  it("filters empty sources and deduplicates requests", async () => {
    const promise = preloadImages(["dedupe-a", "dedupe-a", ""]);

    expect(MockImage.instances).toHaveLength(1);

    finishLastImage();
    await promise;
  });

  it("resolves when an image fails to load", async () => {
    const promise = preloadImages(["error-a"]);

    finishLastImage("onerror");

    await expect(promise).resolves.toBeUndefined();
  });

  it("resolves immediately for an already complete image", async () => {
    await preloadImages(["complete-a"]);

    expect(MockImage.instances).toHaveLength(1);
  });

  it("does not reload an image that already loaded", async () => {
    const firstLoad = preloadImages(["cached-a"]);
    finishLastImage();
    await firstLoad;
    expect(MockImage.instances).toHaveLength(1);

    await preloadImages(["cached-a"]);

    expect(MockImage.instances).toHaveLength(1);
  });

  it("shares one request while an image is loading", async () => {
    const firstLoad = preloadImages(["shared-a"]);
    const secondLoad = preloadImages(["shared-a"]);

    expect(MockImage.instances).toHaveLength(1);

    finishLastImage();
    await Promise.all([firstLoad, secondLoad]);
  });

  it("times out without waiting for a stalled image", async () => {
    await expect(
      preloadImagesWithTimeout(["stalled-a"], 10),
    ).resolves.toBeUndefined();
  });

  it("waits for images when no timeout is configured", async () => {
    await preloadImagesWithTimeout(["complete-b"]);

    expect(MockImage.instances).toHaveLength(1);
  });
});
