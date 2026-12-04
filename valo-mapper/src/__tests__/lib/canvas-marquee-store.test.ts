import { canvasMarqueeStore } from "@/lib/canvas-marquee-store";

describe("canvasMarqueeStore", () => {
  beforeEach(() => {
    canvasMarqueeStore.set(null);
  });

  afterEach(() => {
    canvasMarqueeStore.set(null);
  });

  it("starts with no marquee", () => {
    expect(canvasMarqueeStore.getSnapshot()).toBeNull();
    expect(canvasMarqueeStore.getServerSnapshot()).toBeNull();
  });

  it("stores a rectangle and notifies subscribers", () => {
    const listener = jest.fn();
    const unsubscribe = canvasMarqueeStore.subscribe(listener);
    const rect = { x: 10, y: 20, width: 100, height: 50 };

    canvasMarqueeStore.set(rect);

    expect(canvasMarqueeStore.getSnapshot()).toEqual(rect);
    expect(listener).toHaveBeenCalledTimes(1);

    unsubscribe();
  });

  it("does not notify when setting an identical rectangle", () => {
    const listener = jest.fn();
    const unsubscribe = canvasMarqueeStore.subscribe(listener);

    canvasMarqueeStore.set({ x: 10, y: 20, width: 100, height: 50 });
    canvasMarqueeStore.set({ x: 10, y: 20, width: 100, height: 50 });

    expect(listener).toHaveBeenCalledTimes(1);

    unsubscribe();
  });

  it("notifies when the rectangle changes", () => {
    const listener = jest.fn();
    const unsubscribe = canvasMarqueeStore.subscribe(listener);

    canvasMarqueeStore.set({ x: 10, y: 20, width: 100, height: 50 });
    canvasMarqueeStore.set({ x: 11, y: 20, width: 100, height: 50 });

    expect(listener).toHaveBeenCalledTimes(2);

    unsubscribe();
  });

  it("notifies when clearing an active marquee", () => {
    const listener = jest.fn();
    const unsubscribe = canvasMarqueeStore.subscribe(listener);
    canvasMarqueeStore.set({ x: 10, y: 20, width: 100, height: 50 });

    canvasMarqueeStore.set(null);

    expect(canvasMarqueeStore.getSnapshot()).toBeNull();
    expect(listener).toHaveBeenCalledTimes(2);

    unsubscribe();
  });

  it("does not notify when clearing an empty marquee", () => {
    const listener = jest.fn();
    const unsubscribe = canvasMarqueeStore.subscribe(listener);

    canvasMarqueeStore.set(null);

    expect(listener).not.toHaveBeenCalled();

    unsubscribe();
  });

  it("stops notifying after unsubscribe", () => {
    const listener = jest.fn();
    const unsubscribe = canvasMarqueeStore.subscribe(listener);

    unsubscribe();
    canvasMarqueeStore.set({ x: 1, y: 2, width: 3, height: 4 });

    expect(listener).not.toHaveBeenCalled();
  });

  it("notifies every subscriber", () => {
    const first = jest.fn();
    const second = jest.fn();
    const unsubscribeFirst = canvasMarqueeStore.subscribe(first);
    const unsubscribeSecond = canvasMarqueeStore.subscribe(second);

    canvasMarqueeStore.set({ x: 1, y: 2, width: 3, height: 4 });

    expect(first).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(1);

    unsubscribeFirst();
    unsubscribeSecond();
  });
});
