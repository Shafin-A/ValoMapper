import { useTranslations } from "next-intl";
import { useState } from "react";

import { InfoHint } from "@/components/shared/info-hint";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useCanvasPhase } from "@/contexts/canvas-context";
import { useCollaborativeCanvas } from "@/hooks/use-collaborative-canvas";
import { phaseHasContent } from "@/hooks/canvas/use-phase-manager";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/cn";

interface PhaseButtonProps {
  phaseNumber: number;
  shortcut?: "A" | "D";
  isEdited: boolean;
  hasContent: boolean;
  isSelected: boolean;
}

const PhaseButton = ({
  phaseNumber,
  shortcut,
  isEdited,
  hasContent,
  isSelected,
}: PhaseButtonProps) => {
  const t = useTranslations("tools");
  const editLabel = isEdited
    ? hasContent
      ? ` ${t("phaseEdited")}`
      : ` ${t("phaseEmpty")}`
    : "";

  const tooltipText =
    shortcut ??
    (isEdited ? (hasContent ? t("edited") : t("emptyStep")) : undefined);

  const button = (
    <ToggleGroupItem
      value={phaseNumber.toString()}
      aria-label={`${t("phase", { number: phaseNumber })}${editLabel}`}
      className="relative"
    >
      {phaseNumber}
      {isEdited && (
        <span
          aria-hidden="true"
          className={cn(
            "absolute right-1 top-1 size-1.5 rounded-full",
            hasContent
              ? "bg-current opacity-70"
              : "border border-current opacity-60",
          )}
        />
      )}
    </ToggleGroupItem>
  );

  if (isSelected || !tooltipText) {
    return button;
  }

  return (
    <Tooltip>
      <TooltipTrigger asChild>{button}</TooltipTrigger>
      <TooltipContent>{tooltipText}</TooltipContent>
    </Tooltip>
  );
};

export const PhasePicker = () => {
  const t = useTranslations("tools");
  const isMobile = useIsMobile();
  const {
    phases,
    currentPhaseIndex,
    switchToPhase,
    transitionToPhase,
    isTransitioning,
    editedPhases,
  } = useCanvasPhase();
  const { notifyPhaseChanged } = useCollaborativeCanvas();
  const [pendingPhaseIndex, setPendingPhaseIndex] = useState<number | null>(
    null,
  );

  const activePhaseIndex = pendingPhaseIndex ?? currentPhaseIndex;

  const handlePhaseSwitch = async (newIndex: number) => {
    if (isTransitioning.current) return;

    setPendingPhaseIndex(newIndex);

    const fromPhase = phases[currentPhaseIndex];
    const toPhase = phases[newIndex];

    if (editedPhases.has(newIndex)) {
      await transitionToPhase(fromPhase, toPhase, 200);
    }

    switchToPhase(newIndex);
    notifyPhaseChanged(newIndex);
    setPendingPhaseIndex(null);
  };

  return (
    <div className="space-y-2 mt-4" data-tour="phases">
      <div className="flex items-center justify-between">
        <span className="text-base font-semibold">{t("phases")}</span>
        <InfoHint label={t("aboutPhases")}>
          <div className="space-y-2">
            {isMobile ? (
              <p>{t("phaseTapHelp")}</p>
            ) : (
              <>
                <p>{t("phaseKeysHelp")}</p>
                <p>{t("phaseDetailHelp")}</p>
              </>
            )}
          </div>
        </InfoHint>
      </div>
      <ToggleGroup
        type="single"
        className="grid grid-cols-5 gap-2 w-full"
        defaultValue="1"
        value={(activePhaseIndex + 1).toString()}
        onValueChange={(value) => {
          if (value) {
            handlePhaseSwitch(Number(value) - 1);
          }
        }}
        rounded
      >
        {phases.map((phase, i) => {
          const phaseNum = i + 1;
          const isPrevious = phaseNum === currentPhaseIndex;
          const isNext = phaseNum === currentPhaseIndex + 2;
          const isEdited = editedPhases.has(i);

          return (
            <PhaseButton
              key={phaseNum}
              phaseNumber={phaseNum}
              shortcut={isPrevious ? "A" : isNext ? "D" : undefined}
              isEdited={isEdited}
              hasContent={phaseHasContent(phase)}
              isSelected={i === activePhaseIndex}
            />
          );
        })}
      </ToggleGroup>
    </div>
  );
};
