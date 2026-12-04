import { renderHook } from "@testing-library/react";
import { usePositionScaling } from "@/hooks/canvas/use-position-scaling";
import type { AbilityCanvas, AgentCanvas } from "@/lib/types";

const createAgent = (
  id: string,
  x: number,
  y: number,
): AgentCanvas => ({
  id,
  name: "Jett",
  role: "Duelist",
  isAlly: true,
  x,
  y,
});

const createAbility = (
  id: string,
  x: number,
  y: number,
): AbilityCanvas => ({
  id,
  name: "Smoke",
  action: "brim_smoke",
  isAlly: true,
  x,
  y,
});

const applyUpdater = <T,>(
  updater: T[] | ((previous: T[]) => T[]),
  previous: T[],
): T[] =>
  typeof updater === "function"
    ? (updater as (items: T[]) => T[])(previous)
    : updater;

describe("usePositionScaling", () => {
  it("scales agents and abilities around the map center", () => {
    const agents = [
      createAgent("center", 400, 300),
      createAgent("corner", 0, 0),
    ];
    const abilities = [createAbility("ability", 800, 600)];
    const setAgents = jest.fn();
    const setAbilities = jest.fn();

    renderHook(() =>
      usePositionScaling(
        { width: 1000, height: 800 },
        { width: 800, height: 600 },
        agents,
        setAgents,
        abilities,
        setAbilities,
        2560,
      ),
    );

    const agentUpdater = setAgents.mock.calls[0][0];
    expect(applyUpdater(agentUpdater, agents)).toEqual([
      expect.objectContaining({ id: "center", x: 500, y: 400 }),
      expect.objectContaining({ id: "corner", x: 100, y: 100 }),
    ]);

    const abilityUpdater = setAbilities.mock.calls[0][0];
    expect(applyUpdater(abilityUpdater, abilities)).toEqual([
      expect.objectContaining({ id: "ability", x: 900, y: 700 }),
    ]);
  });

  it("does nothing without previous dimensions", () => {
    const setAgents = jest.fn();
    const setAbilities = jest.fn();

    renderHook(() =>
      usePositionScaling(
        { width: 1000, height: 800 },
        { width: 0, height: 0 },
        [createAgent("a", 10, 10)],
        setAgents,
        [createAbility("b", 20, 20)],
        setAbilities,
        2560,
      ),
    );

    expect(setAgents).not.toHaveBeenCalled();
    expect(setAbilities).not.toHaveBeenCalled();
  });

  it("does nothing when the dimensions are unchanged", () => {
    const setAgents = jest.fn();
    const setAbilities = jest.fn();

    renderHook(() =>
      usePositionScaling(
        { width: 800, height: 600 },
        { width: 800, height: 600 },
        [createAgent("a", 10, 10)],
        setAgents,
        [createAbility("b", 20, 20)],
        setAbilities,
        2560,
      ),
    );

    expect(setAgents).not.toHaveBeenCalled();
    expect(setAbilities).not.toHaveBeenCalled();
  });

  it("skips setters for empty collections", () => {
    const setAgents = jest.fn();
    const setAbilities = jest.fn();

    renderHook(() =>
      usePositionScaling(
        { width: 1000, height: 800 },
        { width: 800, height: 600 },
        [],
        setAgents,
        [],
        setAbilities,
        2560,
      ),
    );

    expect(setAgents).not.toHaveBeenCalled();
    expect(setAbilities).not.toHaveBeenCalled();
  });

  it("processes each new dimension pair once", () => {
    const agents = [createAgent("a", 10, 10)];
    const setAgents = jest.fn();
    const setAbilities = jest.fn();
    const dimensions = { width: 1000, height: 800 };
    const previousDimensions = { width: 800, height: 600 };

    const { rerender } = renderHook(() =>
      usePositionScaling(
        dimensions,
        previousDimensions,
        agents,
        setAgents,
        [],
        setAbilities,
        2560,
      ),
    );

    expect(setAgents).toHaveBeenCalledTimes(1);

    rerender();

    expect(setAgents).toHaveBeenCalledTimes(1);
  });
});
