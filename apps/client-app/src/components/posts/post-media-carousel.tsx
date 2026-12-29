'use client';

import { isVideoAsset } from '@/constants/media.constants';
import type { PostAssetRelation } from '@/types/post.types';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

export interface PostMediaCarouselProps {
  assets: PostAssetRelation[];
  authorUsername: string;
  /** True only for the top above-the-fold post so its cover image gets high LCP fetch priority. */
  isPriority?: boolean;
}

const SCROLL_SETTLE_FALLBACK_MS = 150;

export function PostMediaCarousel({
  assets,
  authorUsername,
  isPriority = false,
}: PostMediaCarouselProps) {
  const sortedAssets = useMemo(
    () => [...assets].sort((a, b) => a.orderIndex - b.orderIndex),
    [assets],
  );
  const slideCount = sortedAssets.length;

  const [activeIndex, setActiveIndex] = useState(0);
  const [statusAnnouncement, setStatusAnnouncement] = useState('');

  const trackRef = useRef<HTMLDivElement | null>(null);
  const slideRefs = useRef<Array<HTMLDivElement | null>>([]);
  const prevButtonRef = useRef<HTMLButtonElement | null>(null);
  const nextButtonRef = useRef<HTMLButtonElement | null>(null);

  const activeIndexRef = useRef(0);
  const settledIndexRef = useRef(0);
  const pendingTargetIndexRef = useRef<number | null>(null);
  const pendingFocusTargetRef = useRef<'prev' | 'next' | null>(null);
  const scrollStartPosRef = useRef<number | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const fallbackTimerRef = useRef<number | null>(null);

  useEffect(() => {
    slideRefs.current.length = slideCount;
    if (slideCount === 0) {
      return;
    }
    if (activeIndexRef.current >= slideCount) {
      activeIndexRef.current = 0;
      settledIndexRef.current = 0;
      pendingTargetIndexRef.current = null;
      pendingFocusTargetRef.current = null;
      scrollStartPosRef.current = null;
      setActiveIndex(0);
      setStatusAnnouncement('');
      trackRef.current?.scrollTo({ left: 0, behavior: 'auto' });
    }
  }, [slideCount]);

  // Run focus redirection after React commits the updated disabled state so 2-slide carousels
  // never attempt to focus the opposite button while it is still disabled.
  useEffect(() => {
    const focusTarget = pendingFocusTargetRef.current;
    if (!focusTarget || slideCount <= 1) {
      return;
    }
    if (focusTarget === 'next' && activeIndex === 0) {
      pendingFocusTargetRef.current = null;
      nextButtonRef.current?.focus({ preventScroll: true });
    } else if (focusTarget === 'prev' && activeIndex === slideCount - 1) {
      pendingFocusTargetRef.current = null;
      prevButtonRef.current?.focus({ preventScroll: true });
    }
  }, [activeIndex, slideCount]);

  const pauseOtherVideos = useCallback((keepIndex: number) => {
    slideRefs.current.forEach((slideEl, index) => {
      if (index === keepIndex || !slideEl) {
        return;
      }
      const videoEl = slideEl.querySelector('video');
      if (videoEl && !videoEl.paused) {
        videoEl.pause();
      }
    });
  }, []);

  const scheduleFocusRedirectIfControlDisabled = useCallback(
    (index: number) => {
      if (typeof document === 'undefined' || slideCount <= 1) {
        return;
      }
      if (index === 0 && document.activeElement === prevButtonRef.current) {
        pendingFocusTargetRef.current = 'next';
      } else if (index === slideCount - 1 && document.activeElement === nextButtonRef.current) {
        pendingFocusTargetRef.current = 'prev';
      }
    },
    [slideCount],
  );

  const getNearestSlideIndex = useCallback(
    (track: HTMLDivElement): number => {
      const viewportCenter = track.scrollLeft + track.clientWidth / 2;
      let nearestIndex = 0;
      let smallestDistance = Number.POSITIVE_INFINITY;

      for (let i = 0; i < slideCount; i += 1) {
        const slideEl = slideRefs.current[i];
        if (!slideEl) {
          continue;
        }
        const slideCenter = slideEl.offsetLeft - track.offsetLeft + slideEl.offsetWidth / 2;
        const distance = Math.abs(slideCenter - viewportCenter);
        if (distance < smallestDistance) {
          smallestDistance = distance;
          nearestIndex = i;
        }
      }

      return nearestIndex;
    },
    [slideCount],
  );

  const finalizeSettledSlide = useCallback(
    (index: number) => {
      pendingTargetIndexRef.current = null;
      scrollStartPosRef.current = null;

      scheduleFocusRedirectIfControlDisabled(index);

      if (index !== activeIndexRef.current) {
        activeIndexRef.current = index;
        setActiveIndex(index);
      }

      pauseOtherVideos(index);

      if (index !== settledIndexRef.current) {
        settledIndexRef.current = index;
        setStatusAnnouncement(`Slide ${index + 1} of ${slideCount}`);
      }
    },
    [pauseOtherVideos, scheduleFocusRedirectIfControlDisabled, slideCount],
  );

  const handleScrollSettled = useCallback(() => {
    const track = trackRef.current;
    if (!track) {
      return;
    }

    // Ignore a settle event emitted at the exact starting position of an earlier scroll
    if (
      pendingTargetIndexRef.current !== null &&
      scrollStartPosRef.current !== null &&
      Math.abs(track.scrollLeft - scrollStartPosRef.current) < 1
    ) {
      return;
    }

    const nearestIndex = getNearestSlideIndex(track);
    finalizeSettledSlide(nearestIndex);
  }, [finalizeSettledSlide, getNearestSlideIndex]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track || slideCount <= 1) {
      return;
    }

    const supportsScrollEnd = 'onscrollend' in window;

    const handleScroll = () => {
      if (pendingTargetIndexRef.current === null && rafIdRef.current === null) {
        rafIdRef.current = window.requestAnimationFrame(() => {
          rafIdRef.current = null;
          const nearest = getNearestSlideIndex(track);
          if (nearest !== activeIndexRef.current) {
            scheduleFocusRedirectIfControlDisabled(nearest);
            activeIndexRef.current = nearest;
            setActiveIndex(nearest);
          }
        });
      }

      if (!supportsScrollEnd) {
        if (fallbackTimerRef.current !== null) {
          window.clearTimeout(fallbackTimerRef.current);
        }
        fallbackTimerRef.current = window.setTimeout(() => {
          fallbackTimerRef.current = null;
          handleScrollSettled();
        }, SCROLL_SETTLE_FALLBACK_MS);
      }
    };

    track.addEventListener('scroll', handleScroll, { passive: true });
    if (supportsScrollEnd) {
      track.addEventListener('scrollend', handleScrollSettled);
    }

    return () => {
      track.removeEventListener('scroll', handleScroll);
      if (supportsScrollEnd) {
        track.removeEventListener('scrollend', handleScrollSettled);
      }
      if (rafIdRef.current !== null) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      if (fallbackTimerRef.current !== null) {
        window.clearTimeout(fallbackTimerRef.current);
        fallbackTimerRef.current = null;
      }
    };
  }, [
    getNearestSlideIndex,
    handleScrollSettled,
    scheduleFocusRedirectIfControlDisabled,
    slideCount,
  ]);

  const scrollToSlide = useCallback(
    (rawTargetIndex: number) => {
      const targetIndex = Math.max(0, Math.min(rawTargetIndex, slideCount - 1));
      const referenceIndex = pendingTargetIndexRef.current ?? activeIndexRef.current;

      if (targetIndex === referenceIndex) {
        return;
      }

      const track = trackRef.current;
      const targetSlide = slideRefs.current[targetIndex];
      if (!track || !targetSlide) {
        return;
      }

      const targetLeft = targetSlide.offsetLeft - track.offsetLeft;
      const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      pendingTargetIndexRef.current = targetIndex;
      scrollStartPosRef.current = track.scrollLeft;
      scheduleFocusRedirectIfControlDisabled(targetIndex);
      activeIndexRef.current = targetIndex;
      setActiveIndex(targetIndex);
      pauseOtherVideos(targetIndex);

      track.scrollTo({
        left: targetLeft,
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
      });

      if (prefersReducedMotion || Math.abs(track.scrollLeft - targetLeft) < 1) {
        finalizeSettledSlide(targetIndex);
      }
    },
    [finalizeSettledSlide, pauseOtherVideos, scheduleFocusRedirectIfControlDisabled, slideCount],
  );

  const handlePrevious = () => {
    const baseIndex = pendingTargetIndexRef.current ?? activeIndexRef.current;
    scrollToSlide(baseIndex - 1);
  };

  const handleNext = () => {
    const baseIndex = pendingTargetIndexRef.current ?? activeIndexRef.current;
    scrollToSlide(baseIndex + 1);
  };

  const renderMediaItem = (relation: PostAssetRelation, index: number) => {
    const { asset } = relation;
    const isVideo = isVideoAsset(asset.fileType, asset.filePath);
    const mediaLabel =
      slideCount > 1
        ? `Post media ${index + 1} of ${slideCount} by @${authorUsername}`
        : `Post media by @${authorUsername}`;

    if (isVideo) {
      return (
        <video
          src={asset.filePath}
          controls
          playsInline
          width={1080}
          height={1080}
          preload={isPriority && index === 0 ? 'metadata' : 'none'}
          aria-label={mediaLabel}
          className="h-full w-full object-contain"
        />
      );
    }

    const isLcpImage = isPriority && index === 0;
    const isHiddenPrioritySlide = isPriority && index > 0;

    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={asset.filePath}
        alt={mediaLabel}
        fetchPriority={isLcpImage ? 'high' : isHiddenPrioritySlide ? 'low' : undefined}
        loading={isLcpImage ? undefined : 'lazy'}
        className="h-full w-full object-contain"
      />
    );
  };

  if (slideCount === 0) {
    return (
      <div className="flex aspect-square w-full items-center justify-center bg-surface-elevated text-sm text-ink-muted">
        No media attached
      </div>
    );
  }

  const singleAsset = sortedAssets[0];
  if (slideCount === 1 && singleAsset) {
    return (
      <div className="relative aspect-square w-full overflow-hidden bg-zinc-950">
        {renderMediaItem(singleAsset, 0)}
      </div>
    );
  }

  const isAtStart = activeIndex === 0;
  const isAtEnd = activeIndex === slideCount - 1;

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={`Post media gallery by @${authorUsername}`}
      className="flex flex-col"
    >
      <div className="relative aspect-square w-full overflow-hidden bg-zinc-950">
        {/* Previous/Next controls precede the track in DOM order per carousel accessibility guidance */}
        <div className="pointer-events-none absolute inset-x-2.5 inset-y-0 z-10 flex items-center justify-between">
          <button
            ref={prevButtonRef}
            type="button"
            aria-label="Previous slide"
            disabled={isAtStart}
            onClick={handlePrevious}
            className="pointer-events-auto inline-flex h-9 w-9 touch-manipulation items-center justify-center rounded-full bg-black/65 text-white shadow-sm backdrop-blur-sm transition-opacity hover:bg-black/80 disabled:pointer-events-none disabled:opacity-0"
          >
            <ChevronLeft aria-hidden="true" className="h-5 w-5" />
          </button>

          <button
            ref={nextButtonRef}
            type="button"
            aria-label="Next slide"
            disabled={isAtEnd}
            onClick={handleNext}
            className="pointer-events-auto inline-flex h-9 w-9 touch-manipulation items-center justify-center rounded-full bg-black/65 text-white shadow-sm backdrop-blur-sm transition-opacity hover:bg-black/80 disabled:pointer-events-none disabled:opacity-0"
          >
            <ChevronRight aria-hidden="true" className="h-5 w-5" />
          </button>
        </div>

        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-3 top-3 z-10 rounded-full bg-black/70 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-sm"
        >
          {activeIndex + 1} / {slideCount}
        </span>

        <div
          ref={trackRef}
          tabIndex={0}
          role="group"
          aria-label="Slides"
          className="no-scrollbar flex h-full w-full touch-manipulation snap-x snap-mandatory overflow-x-auto overscroll-x-contain motion-safe:scroll-smooth"
        >
          {sortedAssets.map((relation, index) => (
            <div
              key={relation.assetId}
              ref={(node) => {
                slideRefs.current[index] = node;
              }}
              role="group"
              aria-roledescription="slide"
              aria-label={`${index + 1} of ${slideCount}`}
              className="h-full w-full shrink-0 snap-center"
            >
              {renderMediaItem(relation, index)}
            </div>
          ))}
        </div>
      </div>

      <p className="visually-hidden" role="status" aria-live="polite">
        {statusAnnouncement}
      </p>

      <nav
        aria-label="Choose a slide"
        className="flex items-center justify-center gap-1 border-b border-border/60 bg-surface py-2"
      >
        {sortedAssets.map((relation, index) => {
          const isActive = index === activeIndex;
          return (
            <button
              key={relation.assetId}
              type="button"
              aria-label={`Go to slide ${index + 1}`}
              aria-current={isActive ? 'true' : undefined}
              onClick={() => scrollToSlide(index)}
              className="inline-flex h-6 w-6 touch-manipulation items-center justify-center rounded-full"
            >
              <span
                aria-hidden="true"
                className={`rounded-full transition-all ${
                  isActive ? 'h-2 w-4 bg-brand' : 'h-1.5 w-1.5 bg-zinc-400/75 hover:bg-zinc-500'
                }`}
              />
            </button>
          );
        })}
      </nav>
    </div>
  );
}
