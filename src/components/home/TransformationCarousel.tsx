import { useEffect, useRef, useState } from 'react';
import type { TransformationSlide } from '../../data/transformations';

type Props = {
  slides: readonly TransformationSlide[];
};

export default function TransformationCarousel({ slides }: Props) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(slides.length > 1);

  const syncFromScroll = () => {
    const el = scrollerRef.current;
    if (!el) return;
    const articles = [...el.children] as HTMLElement[];
    if (!articles.length) return;

    let closest = 0;
    let min = Number.POSITIVE_INFINITY;
    articles.forEach((child, i) => {
      const dist = Math.abs(child.offsetLeft - el.scrollLeft);
      if (dist < min) {
        min = dist;
        closest = i;
      }
    });

    setIndex(closest);
    setCanPrev(el.scrollLeft > 8);
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
  };

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    syncFromScroll();
    el.addEventListener('scroll', syncFromScroll, { passive: true });
    window.addEventListener('resize', syncFromScroll);
    return () => {
      el.removeEventListener('scroll', syncFromScroll);
      window.removeEventListener('resize', syncFromScroll);
    };
  }, [slides.length]);

  const goTo = (i: number) => {
    const el = scrollerRef.current;
    if (!el) return;
    const articles = [...el.children] as HTMLElement[];
    const target = Math.max(0, Math.min(articles.length - 1, i));
    const node = articles[target];
    if (!node) return;
    el.scrollTo({ left: node.offsetLeft, behavior: 'smooth' });
  };

  if (!slides.length) return null;

  return (
    <div className="relative">
      <div
        ref={scrollerRef}
        className="flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth sm:gap-4 md:gap-5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        aria-roledescription="carousel"
        aria-label="Client transformations"
      >
        {slides.map((slide, i) => (
          <article
            key={slide.id}
            className="w-full shrink-0 snap-start md:w-[calc((100%-1.25rem)/2)] lg:w-[calc((100%-2.5rem)/3)]"
            aria-roledescription="slide"
            aria-label={`${slide.label}, ${i + 1} of ${slides.length}`}
          >
            {/*
              Live homepage assets are square OVERR1DE before/after composites.
              Keep 1:1 and object-contain so physique framing is not cropped.
            */}
            <div className="relative aspect-square overflow-hidden bg-[#0c0e10]">
              <img
                src={slide.imageSrc}
                alt={slide.imageAlt}
                width={1400}
                height={1400}
                loading={i < 3 ? 'eager' : 'lazy'}
                decoding="async"
                className="h-full w-full object-contain"
              />
            </div>

            <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2 md:mt-5">
              <p className="font-display text-[0.875rem] tracking-[0.08em] text-obsidian md:text-[0.9375rem]">
                {slide.label}
              </p>
              <p className="font-body text-[0.6875rem] tracking-[0.14em] text-obsidian/35 tabular-nums uppercase">
                {String(i + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
              </p>
            </div>
          </article>
        ))}
      </div>

      <div className="mt-8 flex items-center justify-between gap-6 md:mt-10">
        <div className="flex items-center gap-2" role="tablist" aria-label="Transformation slides">
          {slides.map((slide, i) => (
            <button
              key={slide.id}
              type="button"
              role="tab"
              aria-selected={i === index}
              className={`h-1.5 rounded-full transition-[width,background-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                i === index ? 'w-8 bg-obsidian' : 'w-1.5 bg-obsidian/20 hover:bg-obsidian/40'
              }`}
              aria-label={`Go to transformation ${i + 1}`}
              onClick={() => goTo(i)}
            />
          ))}
        </div>

        <div className="flex items-center gap-2">
          <CarouselButton
            label="Previous transformation"
            disabled={!canPrev}
            onClick={() => goTo(index - 1)}
            direction="prev"
          />
          <CarouselButton
            label="Next transformation"
            disabled={!canNext}
            onClick={() => goTo(index + 1)}
            direction="next"
          />
        </div>
      </div>
    </div>
  );
}

function CarouselButton({
  label,
  disabled,
  onClick,
  direction,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  direction: 'prev' | 'next';
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="inline-flex h-11 w-11 items-center justify-center border border-obsidian/20 text-obsidian transition-colors duration-200 enabled:hover:border-obsidian enabled:hover:bg-obsidian enabled:hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
    >
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        {direction === 'prev' ? (
          <path
            d="M13 8H3M7 4L3 8l4 4"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="square"
            strokeLinejoin="miter"
          />
        ) : (
          <path
            d="M3 8h10M9 4l4 4-4 4"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="square"
            strokeLinejoin="miter"
          />
        )}
      </svg>
    </button>
  );
}
