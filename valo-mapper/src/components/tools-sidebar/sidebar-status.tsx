import { AlertCircle, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";

export const ToolsSidebarStatus = ({
  isLoading,
  isError,
}: {
  isLoading: boolean;
  isError: boolean;
}) => {
  const t = useTranslations("tools");

  return (
    <>
      {isLoading && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-background/80 backdrop-blur-sm">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <span className="text-sm text-muted-foreground">
            {t("loadingTools")}
          </span>
        </div>
      )}

      {isError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-4 text-center bg-background/80 backdrop-blur-sm">
          <AlertCircle className="h-12 w-12 text-destructive" />
          <div className="flex flex-col gap-1">
            <span className="text-sm font-medium">{t("loadLobbyFailed")}</span>
            <span className="text-xs text-muted-foreground">
              {t("tryAgainLater")}
            </span>
          </div>
        </div>
      )}
    </>
  );
};

export const ToolsSidebarLoadingSkeleton = () => {
  const t = useTranslations("tools");

  return (
    <div className="flex flex-col items-center justify-center gap-3 py-8">
      <Loader2 className="h-8 w-8 animate-spin text-primary" />
      <span className="text-sm text-muted-foreground">
        {t("loadingTools")}
      </span>
    </div>
  );
};
