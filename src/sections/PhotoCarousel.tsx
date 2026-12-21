import React, { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { createPortal } from "react-dom";
import { useScrollReveal } from "../hooks/useScrollReveal";

const photos = [
  { src: "/images/4.webp", alt: "Terras" },
  { src: "/images/2.webp", alt: "Overkapping" },
  { src: "/images/bovenaanzicht.webp", alt: "Bovenaanzicht" },
  { src: "/images/plakkaat 0094.webp", alt: "Uitzicht" },
  { src: "/images/20230306_161749.webp", alt: "Woonkamer grote woning" },
  { src: "/images/IMG_20180905_190559.webp", alt: "Binnenspeelruimte" },

  { src: "/images/16.webp", alt: "Uitzicht" },
  { src: "/images/1000014540.webp", alt: "Uitzicht" },
  { src: "/images/DSCN8084.webp", alt: "Uitzicht" },

  {
    src: "/images/56269940_1250816698376488_3599188890470055936_o.webp",
    alt: "Activiteiten",
  },
];

export const PhotoCarousel: React.FC = () => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const { ref, isVisible } = useScrollReveal();
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState<number | null>(
    null,
  );
  const selectedPhoto =
    selectedPhotoIndex === null ? null : photos[selectedPhotoIndex];
  const selectedPhotoNumber =
    selectedPhotoIndex === null ? 0 : selectedPhotoIndex + 1;

  useEffect(() => {
    if (selectedPhotoIndex === null) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSelectedPhotoIndex(null);
      } else if (event.key === "ArrowLeft") {
        setSelectedPhotoIndex((index) =>
          index === null ? null : (index - 1 + photos.length) % photos.length,
        );
      } else if (event.key === "ArrowRight") {
        setSelectedPhotoIndex((index) =>
          index === null ? null : (index + 1) % photos.length,
        );
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedPhotoIndex]);

  const scroll = (direction: "left" | "right") => {
    if (scrollRef.current) {
      const { scrollLeft, clientWidth } = scrollRef.current;
      const scrollAmount = clientWidth * 0.75;
      scrollRef.current.scrollTo({
        left:
          direction === "left"
            ? scrollLeft - scrollAmount
            : scrollLeft + scrollAmount,
        behavior: "smooth",
      });
    }
  };

  return (
    <>
      <section
        ref={ref}
        className={`bg-[#F9F8F5] pb-24 transition-opacity duration-700 ease-out ${
          isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-8 flex items-end justify-between animate-rise-in">
          <div>
            <h2 className="text-3xl font-bold font-serif text-foreground">
              Kijk alvast rond in 4windenhof
            </h2>
            <p className="text-sm sm:text-base text-gray-500 mt-1">
              Een sfeerimpressie van jouw volgende verblijf
            </p>
          </div>

          {/* Scroll Navigatieknoppen */}
          <div className="hidden sm:flex items-center space-x-2">
            <button
              type="button"
              onClick={() => scroll("left")}
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#e8decd] bg-white/85 text-foreground shadow-[0_8px_24px_rgba(17,24,39,0.12)] backdrop-blur-md transition duration-300 hover:-translate-y-0.5 hover:bg-primary hover:text-white hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
              aria-label="Vorige foto"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => scroll("right")}
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#e8decd] bg-white/85 text-foreground shadow-[0_8px_24px_rgba(17,24,39,0.12)] backdrop-blur-md transition duration-300 hover:-translate-y-0.5 hover:bg-primary hover:text-white hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
              aria-label="Volgende foto"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Horizontale scroller */}
        <div
          ref={scrollRef}
          className="flex space-x-4 overflow-x-auto px-4 sm:px-6 lg:px-8 no-scrollbar scroll-smooth snap-x"
          style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
        >
          {photos.map((item, index) => (
            <button
              key={index}
              type="button"
              onClick={() => setSelectedPhotoIndex(index)}
              className="flex-shrink-0 w-72 sm:w-80 md:w-96 h-72 rounded-2xl overflow-hidden snap-start shadow-md group relative hover-lift animate-rise-in text-left"
              style={{ animationDelay: `${index * 70}ms` }}
              aria-label={`Bekijk foto: ${item.alt}`}
            >
              <img
                src={item.src}
                alt={item.alt}
                loading="lazy"
                decoding="async"
                width={720}
                height={720}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 flex items-end p-4">
                <span className="text-white text-sm font-medium">
                  {item.alt}
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {selectedPhoto &&
        createPortal(
          <div
            className="fixed inset-0 z-80 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
            onClick={() => setSelectedPhotoIndex(null)}
            role="dialog"
            aria-modal="true"
            aria-label={`Foto: ${selectedPhoto.alt}`}
          >
            <button
              type="button"
              onClick={() => setSelectedPhotoIndex(null)}
              className="absolute right-4 top-4 z-10 flex h-11 w-11 items-center justify-center rounded-xl border border-white/25 bg-black/35 text-white shadow-lg backdrop-blur-md transition hover:scale-105 hover:bg-black/55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:right-6 sm:top-6"
              aria-label="Sluit foto"
            >
              <X className="h-5 w-5" />
            </button>
            <div
              className="relative mx-auto flex w-fit max-w-full flex-col items-center"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="relative inline-flex max-h-[76vh] max-w-full items-center justify-center overflow-hidden rounded-2xl lg:max-h-[86vh]">
                <img
                  src={selectedPhoto.src}
                  alt={selectedPhoto.alt}
                  className="block h-auto w-auto max-h-[76vh] max-w-full rounded-2xl object-contain shadow-2xl lg:max-h-[86vh]"
                />
                <button
                  type="button"
                  onClick={() =>
                    setSelectedPhotoIndex((index) =>
                      index === null
                        ? null
                        : (index - 1 + photos.length) % photos.length,
                    )
                  }
                  className="absolute left-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-xl border border-white/25 bg-black/35 text-white shadow-lg backdrop-blur-md transition hover:scale-105 hover:bg-black/55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  aria-label="Vorige foto"
                >
                  <ChevronLeft className="h-6 w-6" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setSelectedPhotoIndex((index) =>
                      index === null ? null : (index + 1) % photos.length,
                    )
                  }
                  className="absolute right-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-xl border border-white/25 bg-black/35 text-white shadow-lg backdrop-blur-md transition hover:scale-105 hover:bg-black/55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  aria-label="Volgende foto"
                >
                  <ChevronRight className="h-6 w-6" />
                </button>
                <span className="absolute bottom-3 right-3 rounded-lg border border-white/20 bg-black/55 px-3 py-1 text-xs font-medium text-white shadow-lg backdrop-blur-md">
                  {selectedPhotoNumber} / {photos.length}
                </span>
              </div>
              <p className="mt-3 w-fit max-w-full rounded-lg bg-black/60 px-3 py-2 text-center text-sm text-white">
                {selectedPhoto.alt}
              </p>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
};
