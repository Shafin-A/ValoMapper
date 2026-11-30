import { Settings } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useCanvasView } from "@/contexts/canvas-context";
import type { CanvasBackground } from "@/lib/types";

export const MapSettingsPopover = ({
  disabled,
  showBackgroundSettings,
}: {
  disabled: boolean;
  showBackgroundSettings: boolean;
}) => {
  const t = useTranslations("tools");
  const [open, setOpen] = useState(false);
  const {
    showCallouts,
    setShowCallouts,
    showUltOrbs,
    setShowUltOrbs,
    showSpawnBarriers,
    setShowSpawnBarriers,
    canvasBackground,
    setCanvasBackground,
  } = useCanvasView();

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="h-10 w-10 sm:h-6 sm:w-6"
          aria-label={t("mapSettings")}
          disabled={disabled}
        >
          <Settings
            className={`h-4 w-4 transition-transform duration-300 ${
              open ? "rotate-90" : ""
            }`}
          />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-56" align="end">
        <div className="space-y-4">
          <h4 className="font-medium text-sm">{t("mapSettingsTitle")}</h4>
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <Label htmlFor="show-callouts" className="text-sm">
                {t("showCallouts")}
              </Label>
              <Switch
                id="show-callouts"
                checked={showCallouts}
                onCheckedChange={setShowCallouts}
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="show-spawn-barriers" className="text-sm">
                {t("showSpawnBarriers")}
              </Label>
              <Switch
                id="show-spawn-barriers"
                checked={showSpawnBarriers}
                onCheckedChange={setShowSpawnBarriers}
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="show-ult-orbs" className="text-sm">
                {t("showUltOrbs")}
              </Label>
              <Switch
                id="show-ult-orbs"
                checked={showUltOrbs}
                onCheckedChange={setShowUltOrbs}
              />
            </div>
            {showBackgroundSettings && (
              <div className="space-y-2 border-t pt-3">
                <Label htmlFor="canvas-background" className="text-sm">
                  {t("background")}
                </Label>
                <Select
                  value={canvasBackground}
                  onValueChange={(value) =>
                    setCanvasBackground(value as CanvasBackground)
                  }
                >
                  <SelectTrigger id="canvas-background" className="w-full">
                    <SelectValue placeholder={t("selectBackground")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">{t("backgroundNone")}</SelectItem>
                    <SelectItem value="dots">{t("backgroundDots")}</SelectItem>
                    <SelectItem value="grid">{t("backgroundGrid")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
};
