"use client";

import { BackToHomeButton } from "@/components/shared/back-to-home-button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { FREE_STRATEGY_LIMIT } from "@/lib/consts";
import type { StrategyCleanupGracePeriod } from "@/lib/strategy-cleanup";
import { AlertCircle, Loader2 } from "lucide-react";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";

const PageStateShell = ({
  children,
  narrow = false,
}: {
  children: React.ReactNode;
  narrow?: boolean;
}) => (
  <div
    id="main-content"
    role="main"
    tabIndex={-1}
    className={`min-h-screen flex items-center justify-center ${
      narrow ? "px-4" : ""
    }`}
  >
    {children}
  </div>
);

export const StrategiesLoadingState = ({
  variant,
}: {
  variant: "auth" | "folders";
}) => {
  const t = useTranslations("strategies");

  return (
    <PageStateShell>
      <div className="text-center space-y-4">
        <Loader2 className="w-16 h-16 mx-auto text-primary animate-spin" />
        <p className="text-muted-foreground font-medium">
          {variant === "auth" ? t("loading") : t("loadingFolders")}
        </p>
      </div>
    </PageStateShell>
  );
};

export const StrategiesAuthRequired = () => {
  const t = useTranslations("strategies");

  return (
    <PageStateShell narrow>
      <div className="max-w-md space-y-4">
        <BackToHomeButton />
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>{t("authRequiredTitle")}</AlertTitle>
          <AlertDescription>
            <p>{t("authRequiredDescription")}</p>
          </AlertDescription>
        </Alert>
        <Button asChild className="w-full">
          <Link href="/login?redirect=%2Fstrategies">{t("login")}</Link>
        </Button>
      </div>
    </PageStateShell>
  );
};

export const StrategiesLoadError = ({ error }: { error?: Error | null }) => {
  const t = useTranslations("strategies");

  return (
    <PageStateShell narrow>
      <div className="max-w-md space-y-4">
        <BackToHomeButton />
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>{t("loadFailedTitle")}</AlertTitle>
          <AlertDescription>
            <p>
              {t("loadFailedDescription")} {error?.message}
            </p>
          </AlertDescription>
        </Alert>
      </div>
    </PageStateShell>
  );
};

export const StrategiesCleanupAlert = ({
  gracePeriod,
  keptPreview,
  deletedPreview,
  deletedCount,
  hiddenCount,
}: {
  gracePeriod: StrategyCleanupGracePeriod;
  keptPreview: string;
  deletedPreview: string;
  deletedCount: number;
  hiddenCount: number;
}) => {
  const t = useTranslations("strategies");
  const format = useFormatter();

  return (
    <Alert className="mb-4 border-amber-200 bg-stone-50 text-stone-900 shadow-sm dark:border-amber-900/70 dark:bg-zinc-900 dark:text-zinc-100">
      <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
      <AlertTitle>{t("cleanupTitle")}</AlertTitle>
      <AlertDescription className="space-y-1 text-stone-700 dark:text-zinc-300">
        <p>
          {t("cleanupFreePlan", {
            date: format.dateTime(gracePeriod.endsAt, {
              year: "numeric",
              month: "short",
              day: "numeric",
            }),
          })}
        </p>
        <p>
          {gracePeriod.daysRemaining === 1
            ? t("cleanupDayRemaining", { limit: FREE_STRATEGY_LIMIT })
            : t("cleanupDaysRemaining", {
                count: gracePeriod.daysRemaining,
                limit: FREE_STRATEGY_LIMIT,
              })}
        </p>
        {keptPreview && (
          <p>
            <span className="font-medium">{t("willBeKept")}</span> {keptPreview}.
          </p>
        )}
        {deletedCount > 0 ? (
          <p>
            <span className="font-medium">{t("willBeDeleted")}</span>{" "}
            {deletedPreview}
            {hiddenCount > 0 ? ` ${t("andMore", { count: hiddenCount })}` : ""}.
          </p>
        ) : (
          <p>{t("nothingScheduled")}</p>
        )}
      </AlertDescription>
    </Alert>
  );
};

export const StrategiesSkeleton = () => (
  <div className="space-y-8">
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-64" />
        <div className="flex gap-2">
          <Skeleton className="h-10 w-32" />
          <Skeleton className="h-10 w-32" />
        </div>
      </div>
      <Skeleton className="h-6 w-full max-w-md" />
    </div>
    <div className="flex flex-wrap gap-6">
      {Array.from({ length: 6 }).map((_, i) => (
        <Skeleton key={i} className="h-48 w-64 rounded-lg" />
      ))}
    </div>
  </div>
);
