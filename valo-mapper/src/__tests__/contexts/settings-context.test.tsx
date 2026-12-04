import { act, renderHook } from "@testing-library/react";
import {
  defaultIconSettings,
  SettingsProvider,
  useSettings,
} from "@/contexts/settings-context";
import type { ReactNode } from "react";

const wrapper = ({ children }: { children: ReactNode }) => (
  <SettingsProvider>{children}</SettingsProvider>
);

describe("SettingsProvider", () => {
  it("exposes the default settings", () => {
    const { result } = renderHook(() => useSettings(), { wrapper });

    expect(result.current.agentsSettings).toEqual(defaultIconSettings);
    expect(result.current.abilitiesSettings).toEqual(defaultIconSettings);
    expect(result.current.drawSettings).toEqual({
      size: 5,
      color: "#ffffff",
      isDashed: false,
      isArrowHead: false,
      shape: "freehand",
      opacity: 1,
      traversalTime: null,
    });
    expect(result.current.eraserSettings).toEqual({ size: 5, mode: "line" });
  });

  it("merges partial agent icon settings", () => {
    const { result } = renderHook(() => useSettings(), { wrapper });

    act(() => {
      result.current.updateAgentsSettings({ scale: 50, allyColor: "#00ff00" });
    });

    expect(result.current.agentsSettings).toEqual({
      ...defaultIconSettings,
      scale: 50,
      allyColor: "#00ff00",
    });
    expect(result.current.abilitiesSettings).toEqual(defaultIconSettings);
  });

  it("merges partial ability icon settings independently", () => {
    const { result } = renderHook(() => useSettings(), { wrapper });

    act(() => {
      result.current.updateAbilitiesSettings({ borderWidth: 6 });
    });

    expect(result.current.abilitiesSettings).toEqual({
      ...defaultIconSettings,
      borderWidth: 6,
    });
    expect(result.current.agentsSettings).toEqual(defaultIconSettings);
  });

  it("merges partial draw settings", () => {
    const { result } = renderHook(() => useSettings(), { wrapper });

    act(() => {
      result.current.updateDrawSettings({
        size: 12,
        color: "#ff0000",
        shape: "circle",
        traversalTime: "knife-run",
      });
    });

    expect(result.current.drawSettings).toEqual({
      size: 12,
      color: "#ff0000",
      isDashed: false,
      isArrowHead: false,
      shape: "circle",
      opacity: 1,
      traversalTime: "knife-run",
    });
  });

  it("merges partial eraser settings", () => {
    const { result } = renderHook(() => useSettings(), { wrapper });

    act(() => {
      result.current.updateEraserSettings({ size: 20, mode: "pixel" });
    });

    expect(result.current.eraserSettings).toEqual({ size: 20, mode: "pixel" });
  });

  it("throws when used outside the provider", () => {
    expect(() => renderHook(() => useSettings())).toThrow(
      "useSettings must be used within a SettingsProvider",
    );
  });
});
