import type { Stage } from "konva/lib/Stage";
import {
  useEffect,
  type Dispatch,
  type ForwardedRef,
  type RefObject,
  type SetStateAction,
} from "react";

import type { MapStageHandle } from "./map-stage-types";

export const useForwardedStageHandle = (
  forwardedRef: ForwardedRef<MapStageHandle>,
  stageRef: RefObject<Stage | null>,
  handleDragMove: () => void,
) => {
  useEffect(() => {
    if (!forwardedRef) {
      return;
    }

    const handle = { stage: stageRef.current, handleDragMove };
    if (typeof forwardedRef === "function") {
      forwardedRef(handle);
      return;
    }

    forwardedRef.current = handle;
  }, [forwardedRef, handleDragMove, stageRef]);
};

export const useStageCentering = (
  stageRef: RefObject<Stage | null>,
  width: number,
  height: number,
  scale: number,
  handleDragMove: () => void,
) => {
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const container = stage.container();
    const host = container.parentElement as HTMLElement | null;
    const containerWidth = host?.offsetWidth ?? container.offsetWidth;
    const containerHeight = host?.offsetHeight ?? container.offsetHeight;

    const scaledWidth = stage.width() * stage.scaleX();
    const scaledHeight = stage.height() * stage.scaleY();

    const x = (containerWidth - scaledWidth) / 2;
    const y = (containerHeight - scaledHeight) / 2;

    stage.position({ x, y });
    stage.batchDraw();

    handleDragMove();
  }, [width, height, scale, handleDragMove, stageRef]);
};

export const useStageScaleSync = (
  stageRef: RefObject<Stage | null>,
  setCurrentStageScale: Dispatch<SetStateAction<number>>,
) => {
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const syncStageScale = () => {
      setCurrentStageScale(stage.scaleX());
    };

    syncStageScale();
    stage.on("scaleXChange.canvasScaleSync", syncStageScale);
    stage.on("scaleYChange.canvasScaleSync", syncStageScale);

    return () => {
      stage.off("scaleXChange.canvasScaleSync", syncStageScale);
      stage.off("scaleYChange.canvasScaleSync", syncStageScale);
    };
  }, [setCurrentStageScale, stageRef]);
};

export const useStageResizeSync = (handleDragMove: () => void) => {
  useEffect(() => {
    handleDragMove();

    const handleResize = () => {
      handleDragMove();
    };

    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
    };
  }, [handleDragMove]);
};

export const useStageScaleLayoutSync = (
  scale: number,
  handleDragMove: () => void,
) => {
  useEffect(() => {
    handleDragMove();
  }, [scale, handleDragMove]);
};
