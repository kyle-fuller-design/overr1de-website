import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import type { TransformationFilterId, TransformationResult } from '../../data/transformations';
import { TRANSFORMATION_FILTERS } from '../../data/transformations';

type Props = {
  items: readonly TransformationResult[];
  /** Reserved for later — filters stay hidden until verified categories exist. */
  enableFilters?: boolean;
};

export default function ResultsGallery({ items, enableFilters = false }: Props) {
  const baseId = useId();
  const [filter, setFilter] = useState<TransformationFilterId>('all');
  const [activeId, setActiveId] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const lastFocusRef = useRef<HTMLElement | null>(null);
  const touchStartX = useRef<number | null>(null);

  const results = useMemo(() => {
    const sorted = [...items].sort((a, b) => a.order - b.order);
    if (!enableFilters || filter === 'all') return sorted;
    return sorted.filter((item) => {
      if (filter === 'male' || filter === 'female') return item.category === filter;
      if (filter === 'fat-loss' || filter === 'muscle-gain') return item.outcome === filter;
      return true;
    });
  }, [items, filter, enableFilters]);

  const activeIndex = activeId ? results.findIndex((item) => item.id === activeId) : -1;
  const active = activeIndex >= 0 ? results[activeIndex] : null;

  const openLightbox = (id: string, trigger?: HTMLElement | null) => {
    lastFocusRef.current = trigger ?? (document.activeElement as HTMLElement | null);
    setActiveId(id);
  };

  const closeLightbox = useCallback(() => {
    setActiveId(null);
    requestAnimationFrame(() => {
      lastFocusRef.current?.focus?.();
    });
  }, []);

  const showPrev = useCallback(() => {
    if (activeIndex <= 0) return;
    setActiveId(results[activeIndex - 1]?.id ?? null);
  }, [activeIndex, results]);

  const showNext = useCallback(() => {
    if (activeIndex < 0 || activeIndex >= results.length - 1) return;
    setActiveId(results[activeIndex + 1]?.id ?? null);
  }, [activeIndex, results]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (active) {
      if (!dialog.open) dialog.showModal();
      closeBtnRef.current?.focus();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [active]);

  useEffect(() => {
    if (!active) return;

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeLightbox();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        showPrev();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        showNext();
      }
    };

    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active, closeLightbox, showPrev, showNext]);

  const onTouchStart = (event: React.TouchEvent) => {
    touchStartX.current = event.changedTouches[0]?.clientX ?? null;
  };

  const onTouchEnd = (event: React.TouchEvent) => {
    const start = touchStartX.current;
    const end = event.changedTouches[0]?.clientX;
    touchStartX.current = null;
    if (start == null || end == null) return;
    const delta = end - start;
    if (Math.abs(delta) < 48) return;
    if (delta > 0) showPrev();
    else showNext();
  };

  return (
    <div className="results-gallery">
      {enableFilters ? (
        <div
          className="results-gallery__filters mb-8 flex flex-wrap items-center gap-2.5 md:mb-10 md:gap-3"
          role="group"
          aria-label="Filter transformations"
        >
          {TRANSFORMATION_FILTERS.map((item) => {
            const isActive = filter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`results-gallery__filter font-body text-[0.75rem] font-medium tracking-[0.08em] uppercase transition-colors duration-200 md:text-[0.8125rem] ${
                  isActive ? 'is-active' : ''
                }`}
                aria-pressed={isActive}
                onClick={() => setFilter(item.id)}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      ) : null}

      {results.length === 0 ? (
        <p className="py-16 font-body text-[0.9375rem] text-white/50">
          Verified results for this filter will appear here.
        </p>
      ) : (
        <ul className="results-gallery__grid m-0 grid list-none grid-cols-1 gap-5 p-0 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 lg:gap-x-6 lg:gap-y-8">
          {results.map((item, index) => (
            <li key={item.id}>
              <button
                type="button"
                className="results-gallery__card group block w-full cursor-pointer text-left"
                onClick={(event) => openLightbox(item.id, event.currentTarget)}
                aria-label={`View ${item.label} transformation`}
              >
                <div className="relative aspect-square overflow-hidden bg-[#0c0e10]">
                  <img
                    src={item.compositeSrc}
                    alt={item.compositeAlt}
                    width={700}
                    height={700}
                    sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw"
                    loading={index < 6 ? 'eager' : 'lazy'}
                    decoding="async"
                    className="h-full w-full object-contain transition-opacity duration-300 group-hover:opacity-90"
                  />
                </div>
                <p className="mt-2.5 font-display text-[0.75rem] tracking-[0.1em] text-white uppercase md:mt-3 md:text-[0.8125rem]">
                  {item.label}
                </p>
              </button>
            </li>
          ))}
        </ul>
      )}

      <dialog
        ref={dialogRef}
        className="results-lightbox m-0 max-h-none max-w-none border-0 bg-transparent p-0 text-white"
        aria-labelledby={`${baseId}-lightbox-title`}
        onClose={closeLightbox}
        onClick={(event) => {
          if (event.target === dialogRef.current) closeLightbox();
        }}
      >
        {active ? (
          <div
            className="results-lightbox__shell flex min-h-svh w-screen flex-col bg-obsidian/95"
            onTouchStart={onTouchStart}
            onTouchEnd={onTouchEnd}
          >
            <div className="mx-auto flex w-full max-w-[var(--container-max)] items-center justify-between gap-4 px-[var(--gutter)] pt-[calc(var(--header-height)+0.75rem)] pb-4">
              <div>
                <p
                  id={`${baseId}-lightbox-title`}
                  className="font-display text-[0.9375rem] tracking-[0.08em] uppercase"
                >
                  {active.label}
                </p>
                <p className="mt-1 font-body text-[0.6875rem] tracking-[0.14em] text-white/40 tabular-nums uppercase">
                  {activeIndex + 1} / {results.length}
                </p>
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                className="inline-flex h-11 w-11 items-center justify-center border border-white/20 text-white transition-colors hover:border-ice hover:text-ice focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice"
                aria-label="Close transformation viewer"
                onClick={closeLightbox}
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <path d="M3 3l10 10M13 3 3 13" stroke="currentColor" strokeWidth="1.5" />
                </svg>
              </button>
            </div>

            <div className="relative mx-auto flex w-full max-w-[min(92vw,56rem)] flex-1 items-center justify-center px-[var(--gutter)] pb-10">
              <button
                type="button"
                className="absolute left-[max(0.5rem,calc(var(--gutter)-0.5rem))] top-1/2 z-10 hidden h-11 w-11 -translate-y-1/2 items-center justify-center border border-white/20 bg-obsidian/60 text-white transition-colors hover:border-ice hover:text-ice disabled:opacity-30 md:inline-flex"
                aria-label="Previous transformation"
                disabled={activeIndex <= 0}
                onClick={showPrev}
              >
                <span aria-hidden="true">←</span>
              </button>

              <figure className="m-0 w-full">
                <div className="aspect-square overflow-hidden bg-[#0c0e10]">
                  <img
                    src={active.compositeSrc}
                    alt={active.compositeAlt}
                    width={1600}
                    height={1600}
                    className="h-full w-full object-contain"
                  />
                </div>
                {!active.hasEmbeddedLabels && active.beforeSrc && active.afterSrc ? (
                  <div className="mt-4 grid grid-cols-2 gap-3 md:gap-4">
                    <div>
                      <p className="mb-2 font-body text-[0.6875rem] tracking-[0.16em] text-ice uppercase">
                        Before
                      </p>
                      <img
                        src={active.beforeSrc}
                        alt={active.beforeAlt ?? `${active.label} before`}
                        className="aspect-[3/4] w-full object-cover"
                        loading="lazy"
                      />
                    </div>
                    <div>
                      <p className="mb-2 font-body text-[0.6875rem] tracking-[0.16em] text-ice uppercase">
                        After
                      </p>
                      <img
                        src={active.afterSrc}
                        alt={active.afterAlt ?? `${active.label} after`}
                        className="aspect-[3/4] w-full object-cover"
                        loading="lazy"
                      />
                    </div>
                  </div>
                ) : null}
              </figure>

              <button
                type="button"
                className="absolute right-[max(0.5rem,calc(var(--gutter)-0.5rem))] top-1/2 z-10 hidden h-11 w-11 -translate-y-1/2 items-center justify-center border border-white/20 bg-obsidian/60 text-white transition-colors hover:border-ice hover:text-ice disabled:opacity-30 md:inline-flex"
                aria-label="Next transformation"
                disabled={activeIndex >= results.length - 1}
                onClick={showNext}
              >
                <span aria-hidden="true">→</span>
              </button>
            </div>
          </div>
        ) : null}
      </dialog>

      <style>{`
        .results-gallery__filter {
          min-height: 2.5rem;
          padding: 0.55rem 1.15rem;
          border: 1px solid #3a3c40;
          border-radius: 2px;
          background: transparent;
          color: #fff;
          cursor: pointer;
        }
        .results-gallery__filter.is-active {
          border-color: #59fffc;
          background: #59fffc;
          color: #08090b;
        }
        .results-gallery__filter:hover:not(.is-active),
        .results-gallery__filter:focus-visible:not(.is-active) {
          border-color: #59fffc;
          color: #59fffc;
          outline: none;
        }
        .results-gallery__card:focus-visible {
          outline: 2px solid #59fffc;
          outline-offset: 4px;
        }
        .results-lightbox::backdrop {
          background: rgba(8, 9, 11, 0.88);
        }
        .results-lightbox[open] {
          display: block;
        }
        @media (prefers-reduced-motion: reduce) {
          .results-gallery__card img,
          .results-gallery__filter {
            transition: none !important;
          }
        }
      `}</style>
    </div>
  );
}
