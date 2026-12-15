import { Button } from "@/components/ui/button";
import { Image as ImageIcon, Loader2 } from "lucide-react";
import { useCanvasEntityActions } from "@/contexts/canvas-context";
import {
  ALLOWED_IMAGE_UPLOAD_MIME_TYPES,
  IMAGE_UPLOAD_ACCEPT_ATTR,
  MAP_SIZE,
} from "@/lib/consts";
import { getNextId } from "@/lib/ids";
import { Vector2d } from "konva/lib/types";
import { toast } from "sonner";
import React, { useCallback, useRef, useState } from "react";
import type { ImageCanvas } from "@/lib/types";
import { useTranslations } from "next-intl";
import { useParams } from "next/navigation";

interface ImageUploadButtonProps extends React.ComponentPropsWithoutRef<
  typeof Button
> {
  mapPosition: Vector2d;
  onImageAdded?: (image: ImageCanvas) => void;
}

export const ImageUploadButton = React.forwardRef<
  HTMLButtonElement,
  ImageUploadButtonProps
>(({ mapPosition, onImageAdded, onClick, ...props }, ref) => {
  const t = useTranslations("canvas.imageUpload");
  const params = useParams<{ lobbyCode?: string }>();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { setImagesOnCanvas } = useCanvasEntityActions();
  const [isUploading, setIsUploading] = useState(false);

  const handleUploadClick = useCallback(() => {
    if (isUploading) return;
    fileInputRef.current?.click();
  }, [isUploading]);

  const handleFileChange = useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file) return;

      if (
        !ALLOWED_IMAGE_UPLOAD_MIME_TYPES.includes(
          file.type as (typeof ALLOWED_IMAGE_UPLOAD_MIME_TYPES)[number],
        )
      ) {
        toast.error(t("unsupportedType"));
        event.target.value = "";
        return;
      }

      setIsUploading(true);
      const objectUrl = URL.createObjectURL(file);

      try {
        let dimensions: { width: number; height: number };

        try {
          dimensions = await new Promise<{ width: number; height: number }>(
            (resolve, reject) => {
              const img = new Image();
              img.onload = () => {
                URL.revokeObjectURL(objectUrl);
                resolve({ width: img.naturalWidth, height: img.naturalHeight });
              };
              img.onerror = () => {
                URL.revokeObjectURL(objectUrl);
                reject(new Error("Failed to load image"));
              };
              img.src = objectUrl;
            },
          );
        } catch (err) {
          toast.error(
            err instanceof Error ? err.message : t("invalidFile"),
          );
          return;
        }

        const { width, height } = dimensions;

        let url: string;
        try {
          const formData = new FormData();
          formData.append("image", file);
          formData.append("lobbyCode", params?.lobbyCode ?? "");
          const response = await fetch("/api/images/upload", {
            method: "POST",
            body: formData,
          });

          if (!response.ok) {
            const err = await response.json().catch(() => ({}));
            throw new Error(err?.error ?? "Upload failed");
          }

          const data = await response.json();
          url = data.url as string;
        } catch (err) {
          toast.error(
            err instanceof Error ? err.message : t("failed"),
          );
          return;
        }

        const maxSize = 500;
        let scaledWidth = width;
        let scaledHeight = height;

        if (scaledWidth >= scaledHeight && scaledWidth > maxSize) {
          scaledHeight = (scaledHeight * maxSize) / scaledWidth;
          scaledWidth = maxSize;
        } else if (scaledHeight > scaledWidth && scaledHeight > maxSize) {
          scaledWidth = (scaledWidth * maxSize) / scaledHeight;
          scaledHeight = maxSize;
        }

        const newImage: ImageCanvas = {
          id: getNextId("image"),
          src: url,
          x: mapPosition.x + MAP_SIZE / 2 + Math.round(Math.random() * 20),
          y: mapPosition.y + MAP_SIZE / 2 + Math.round(Math.random() * 20),
          width: scaledWidth,
          height: scaledHeight,
        };

        setImagesOnCanvas((prev) => [...prev, newImage]);
        onImageAdded?.(newImage);
      } finally {
        setIsUploading(false);
        event.target.value = "";
      }
    },
    [mapPosition, onImageAdded, params?.lobbyCode, setImagesOnCanvas, t],
  );

  const handleClick = useCallback(
    (event: React.MouseEvent<HTMLButtonElement>) => {
      onClick?.(event);
      if (!event.defaultPrevented) {
        handleUploadClick();
      }
    },
    [onClick, handleUploadClick],
  );

  return (
    <>
      <input
        data-testid="image-upload-input"
        ref={fileInputRef}
        type="file"
        accept={IMAGE_UPLOAD_ACCEPT_ATTR}
        aria-label={t("uploadImage")}
        onChange={handleFileChange}
        style={{ display: "none" }}
      />
      <Button
        ref={ref}
        variant="ghost"
        size="lg"
        aria-label={isUploading ? t("uploadingImage") : t("uploadImage")}
        onClick={handleClick}
        disabled={isUploading || props.disabled}
        {...props}
      >
        {isUploading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <ImageIcon />
        )}
      </Button>
    </>
  );
});

ImageUploadButton.displayName = "ImageUploadButton";
