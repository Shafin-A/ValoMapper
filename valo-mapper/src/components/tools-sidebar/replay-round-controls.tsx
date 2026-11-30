import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { MatchEventLog } from "@/components/matches/match-event-log";
import { MatchRoundSelector } from "@/components/matches/match-round-selector";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import type { MatchPlayers, MatchRound } from "@/lib/matches";

export interface MatchReviewControls {
  mapName: string;
  queueLabel?: string;
  rounds: MatchRound[];
  selectedRoundNumber: number;
  currentPlayerTeamId?: string;
  currentPlayerBestRoundNumber?: number;
  selectedEventIndex: number | null;
  players: MatchPlayers;
  currentPlayerPuuid?: string;
  onSelectRound: (roundNumber: number) => void;
  onSelectEvent: (eventIndex: number) => void;
}

export const ReplayRoundControls = ({
  reviewControls,
}: {
  reviewControls: MatchReviewControls;
}) => {
  const t = useTranslations("tools");
  const [isReviewSheetOpen, setIsReviewSheetOpen] = useState(false);

  const selectedReviewRoundIndex = reviewControls.rounds.findIndex(
    (round) => round.roundNumber === reviewControls.selectedRoundNumber,
  );
  const selectedReviewRound =
    selectedReviewRoundIndex >= 0
      ? reviewControls.rounds[selectedReviewRoundIndex]
      : null;
  const hasPreviousReviewRound = selectedReviewRoundIndex > 0;
  const hasNextReviewRound =
    selectedReviewRoundIndex >= 0 &&
    selectedReviewRoundIndex < reviewControls.rounds.length - 1;

  const handleReviewRoundStep = (direction: -1 | 1) => {
    if (selectedReviewRoundIndex < 0) {
      return;
    }

    const nextRound =
      reviewControls.rounds[selectedReviewRoundIndex + direction];
    if (!nextRound) {
      return;
    }

    reviewControls.onSelectRound(nextRound.roundNumber);
  };

  if (!selectedReviewRound) {
    return null;
  }

  return (
    <div className="mt-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-base font-semibold">{t("rounds")}</span>
      </div>

      <div className="grid grid-cols-[auto_1fr_auto] gap-2">
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="h-12 w-12 border-slate-700 bg-slate-950 text-white hover:bg-slate-900"
          onClick={() => handleReviewRoundStep(-1)}
          disabled={!hasPreviousReviewRound}
          aria-label={t("selectPreviousRound")}
        >
          <ChevronLeft className="h-4 w-4 rtl:rotate-180" />
        </Button>

        <Sheet open={isReviewSheetOpen} onOpenChange={setIsReviewSheetOpen}>
          <SheetTrigger asChild>
            <Button
              type="button"
              variant="outline"
              className="h-12 justify-center border-slate-700 bg-slate-950 px-4 text-center text-base font-semibold text-white hover:bg-slate-900"
            >
              {t("round", {
                number: reviewControls.selectedRoundNumber,
              })}
            </Button>
          </SheetTrigger>

          <SheetContent
            side="left"
            className="gap-0 border-slate-800 bg-slate-950 px-0 text-white w-[min(420px,calc(100vw-1rem))] max-w-[420px] sm:max-w-[420px]"
          >
            <SheetHeader className="border-b border-slate-800 px-5 py-4 text-start">
              <div className="pr-8">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-white/70">
                  {t("matchReview")}
                </p>
                <SheetTitle className="mt-1 text-lg text-white">
                  {t("matchReviewTitle", {
                    map: reviewControls.mapName,
                    round: reviewControls.selectedRoundNumber,
                  })}
                </SheetTitle>
                <SheetDescription className="text-white/60">
                  {t("browseRounds")}
                </SheetDescription>
              </div>
            </SheetHeader>

            <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-hidden px-5 py-4">
              <MatchRoundSelector
                rounds={reviewControls.rounds}
                selectedRoundNumber={reviewControls.selectedRoundNumber}
                currentPlayerTeamId={reviewControls.currentPlayerTeamId}
                currentPlayerBestRoundNumber={
                  reviewControls.currentPlayerBestRoundNumber
                }
                queueLabel={reviewControls.queueLabel}
                onSelectRound={reviewControls.onSelectRound}
              />

              <MatchEventLog
                containerClassName="h-auto min-h-0 flex-1 md:h-auto"
                scrollAreaClassName="h-full md:h-full"
                events={selectedReviewRound.eventLog}
                players={reviewControls.players}
                currentPlayerPuuid={reviewControls.currentPlayerPuuid}
                selectedEventIndex={reviewControls.selectedEventIndex}
                onSelectEvent={reviewControls.onSelectEvent}
              />
            </div>
          </SheetContent>
        </Sheet>

        <Button
          type="button"
          variant="outline"
          size="icon"
          className="h-12 w-12 border-slate-700 bg-slate-950 text-white hover:bg-slate-900"
          onClick={() => handleReviewRoundStep(1)}
          disabled={!hasNextReviewRound}
          aria-label={t("selectNextRound")}
        >
          <ChevronRight className="h-4 w-4 rtl:rotate-180" />
        </Button>
      </div>
    </div>
  );
};
