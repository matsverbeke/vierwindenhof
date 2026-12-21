import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

export type PhotoViewerPhoto = {
  src: string;
  alt: string;
  caption: string;
};

type PhotoViewerProps = {
  photos: PhotoViewerPhoto[];
  initialIndex: number;
  onClose: () => void;
};

export const PhotoViewer: React.FC<PhotoViewerProps> = ({
  photos,
  initialIndex,
  onClose,
}) => {
  const [selectedIndex, setSelectedIndex] = useState(initialIndex);
  const [incomingIndex, setIncomingIndex] = useState<number | null>(null);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const isNavigating = useRef(false);
  const isClosing = useRef(false);
  const navigationRequest = useRef(0);
  const decodedImages = useRef(new Map<string, Promise<HTMLImageElement>>());
  const stageRef = useRef<HTMLDivElement>(null);
  const [stageSize, setStageSize] = useState({ width: 0, height: 0 });
  const [imageDimensions, setImageDimensions] = useState<
    Record<string, { width: number; height: number }>
  >({});
  const currentPhoto = photos[selectedIndex];
  const displayedIndex = incomingIndex ?? selectedIndex;
  const displayedPhoto = photos[displayedIndex];

  useEffect(() => {
    const frame = requestAnimationFrame(() => setIsOpen(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const observer = new ResizeObserver(([entry]) => {
      if (entry) {
        setStageSize({
          width: entry.contentRect.width,
          height: entry.contentRect.height,
        });
      }
    });

    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  const getImageStyle = (src: string): React.CSSProperties | undefined => {
    const dimensions = imageDimensions[src];
    if (!dimensions || !stageSize.width || !stageSize.height) return undefined;

    const scale = Math.min(
      stageSize.width / dimensions.width,
      stageSize.height / dimensions.height,
    );

    return {
      width: dimensions.width * scale,
      height: dimensions.height * scale,
    };
  };

  const recordImageDimensions =
    (src: string) => (event: React.SyntheticEvent<HTMLImageElement>) => {
      const { naturalWidth, naturalHeight } = event.currentTarget;
      if (!naturalWidth || !naturalHeight) return;

      setImageDimensions((current) => ({
        ...current,
        [src]: {
          width: naturalWidth,
          height: naturalHeight,
        },
      }));
    };

  const loadPhoto = useCallback((src: string) => {
    const existing = decodedImages.current.get(src);
    if (existing) return existing;

    const image = new Image();
    image.src = src;
    const decoded = image.decode().then(
      () => image,
      (error: unknown) => {
        decodedImages.current.delete(src);
        throw error;
      },
    );
    decodedImages.current.set(src, decoded);
    return decoded;
  }, []);

  useEffect(() => {
    const adjacentIndices = [
      (selectedIndex - 1 + photos.length) % photos.length,
      (selectedIndex + 1) % photos.length,
    ];
    const retainedSources = new Set([
      photos[selectedIndex].src,
      ...adjacentIndices.map((index) => photos[index].src),
    ]);

    for (const src of decodedImages.current.keys()) {
      if (!retainedSources.has(src)) {
        decodedImages.current.delete(src);
      }
    }

    for (const index of adjacentIndices) {
      const photo = photos[index];
      void loadPhoto(photo.src).catch((error: unknown) => {
        console.error(
          `Could not preload photo viewer image: ${photo.src}`,
          error,
        );
      });
    }
  }, [loadPhoto, photos, selectedIndex]);

  const showPhoto = useCallback(
    (direction: -1 | 1) => {
      if (isNavigating.current || isClosing.current) return;

      const nextIndex =
        (selectedIndex + direction + photos.length) % photos.length;
      const requestId = ++navigationRequest.current;
      isNavigating.current = true;

      void loadPhoto(photos[nextIndex].src).then(
        (nextImage) => {
          if (requestId !== navigationRequest.current) return;
          setImageDimensions((current) => ({
            ...current,
            [photos[nextIndex].src]: {
              width: nextImage.naturalWidth,
              height: nextImage.naturalHeight,
            },
          }));
          setIncomingIndex(nextIndex);
          requestAnimationFrame(() => {
            if (requestId === navigationRequest.current) {
              setIsTransitioning(true);
            }
          });
        },
        (error: unknown) => {
          if (requestId !== navigationRequest.current) return;
          isNavigating.current = false;
          console.error(
            `Could not decode photo viewer image: ${photos[nextIndex].src}`,
            error,
          );
        },
      );
    },
    [loadPhoto, photos, selectedIndex],
  );

  const closePhoto = useCallback(() => {
    if (isClosing.current) return;
    isClosing.current = true;
    navigationRequest.current += 1;
    isNavigating.current = false;
    setIsOpen(false);
  }, []);

  const handleCloseTransitionEnd = (
    event: React.TransitionEvent<HTMLDivElement>,
  ) => {
    if (
      isClosing.current &&
      event.target === event.currentTarget &&
      event.propertyName === "opacity"
    ) {
      onClose();
    }
  };

  const finishPhotoTransition = () => {
    if (incomingIndex === null || isClosing.current) return;
    setSelectedIndex(incomingIndex);
    setIncomingIndex(null);
    setIsTransitioning(false);
    isNavigating.current = false;
  };

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closePhoto();
      } else if (event.key === "ArrowLeft") {
        showPhoto(-1);
      } else if (event.key === "ArrowRight") {
        showPhoto(1);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [closePhoto, showPhoto]);

  const handleTouchStart = (event: React.TouchEvent<HTMLDivElement>) => {
    const touch = event.touches[0];
    if (touch) {
      touchStart.current = { x: touch.clientX, y: touch.clientY };
    }
  };

  const handleTouchEnd = (event: React.TouchEvent<HTMLDivElement>) => {
    const start = touchStart.current;
    const touch = event.changedTouches[0];
    touchStart.current = null;
    if (!start || !touch) return;

    const deltaX = touch.clientX - start.x;
    const deltaY = touch.clientY - start.y;
    if (Math.abs(deltaX) > 48 && Math.abs(deltaX) > Math.abs(deltaY)) {
      showPhoto(deltaX < 0 ? 1 : -1);
    }
  };

  return createPortal(
    <div
      className={`fixed inset-0 z-80 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md transition-opacity duration-300 ease-out ${
        isOpen ? "opacity-100" : "opacity-0"
      }`}
      onClick={closePhoto}
      onTransitionEnd={handleCloseTransitionEnd}
      role="dialog"
      aria-modal="true"
      aria-label={`Foto: ${displayedPhoto.alt}`}
    >
      <button
        type="button"
        onClick={closePhoto}
        className="absolute right-4 top-4 z-10 flex h-11 w-11 items-center justify-center rounded-xl border border-white/25 bg-black/35 text-white shadow-lg backdrop-blur-md transition hover:scale-105 hover:bg-black/55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:right-6 sm:top-6"
        aria-label="Sluit foto"
      >
        <X className="h-5 w-5" />
      </button>
      <div
        className={`relative mx-auto flex w-[94vw] max-w-full flex-col items-center transition-[opacity,transform] duration-300 ease-out lg:max-w-[1500px] ${
          isOpen
            ? "translate-y-0 scale-100 opacity-100"
            : "translate-y-2 scale-95 opacity-0"
        }`}
        onClick={(event) => event.stopPropagation()}
      >
        <div
          className="relative flex h-[70vh] w-full max-w-full touch-pan-y items-center justify-center overflow-hidden rounded-3xl [clip-path:inset(0_round_1.5rem)] lg:h-[80vh] lg:rounded-2xl lg:[clip-path:inset(0_round_1rem)]"
          ref={stageRef}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          onTouchCancel={() => {
            touchStart.current = null;
          }}
        >
          <img
            src={currentPhoto.src}
            alt={currentPhoto.alt}
            onLoad={recordImageDimensions(currentPhoto.src)}
            style={getImageStyle(currentPhoto.src)}
            className={`block h-auto w-auto max-h-full max-w-full rounded-3xl object-contain shadow-2xl lg:rounded-2xl ${
              incomingIndex === null
                ? "opacity-100 transition-none"
                : `transition-opacity duration-200 ease-in-out ${
                    isTransitioning ? "opacity-0" : "opacity-100"
                  }`
            }`}
          />
          {incomingIndex !== null && (
            <img
              src={photos[incomingIndex].src}
              alt={photos[incomingIndex].alt}
              onLoad={recordImageDimensions(photos[incomingIndex].src)}
              style={getImageStyle(photos[incomingIndex].src)}
              onTransitionEnd={(event) => {
                if (event.propertyName === "opacity") {
                  finishPhotoTransition();
                }
              }}
              className={`absolute left-1/2 top-1/2 h-auto w-auto max-h-full max-w-full -translate-x-1/2 -translate-y-1/2 rounded-3xl object-contain shadow-2xl transition-opacity duration-200 ease-in-out lg:rounded-2xl ${
                isTransitioning ? "opacity-100" : "opacity-0"
              }`}
            />
          )}
        </div>
        <div className="mt-4 flex w-fit min-w-60 items-center gap-3 sm:gap-5 md:min-w-75">
          {photos.length > 1 && (
            <button
              type="button"
              onClick={() => showPhoto(-1)}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/25 bg-black/35 text-white shadow-lg backdrop-blur-md transition hover:scale-105 hover:bg-black/55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              aria-label="Vorige foto"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>
          )}
          <div className="min-w-0 flex-1 text-center text-white">
            <p className="text-sm sm:text-base">{displayedPhoto.caption}</p>
            <p className="mt-1 text-xs text-white/70">
              {displayedIndex + 1} / {photos.length}
            </p>
          </div>
          {photos.length > 1 && (
            <button
              type="button"
              onClick={() => showPhoto(1)}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/25 bg-black/35 text-white shadow-lg backdrop-blur-md transition hover:scale-105 hover:bg-black/55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              aria-label="Volgende foto"
            >
              <ChevronRight className="h-6 w-6" />
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
};
