import React, { useEffect, useRef, useState } from 'react';
import type { ScrollAnimationStyle } from '../../types/webixo';

interface ScrollRevealProps {
  styleType: ScrollAnimationStyle;
  delayMs?: number;
  direction?: 'left' | 'right';
  disabled?: boolean;
  className?: string;
  children: React.ReactNode;
}

function getHiddenTransform(styleType: ScrollAnimationStyle, direction: 'left' | 'right'): string {
  switch (styleType) {
    case 'rise':
      return 'translate3d(0, 24px, 0)';
    case 'curtain':
      return 'translate3d(0, 14px, 0) scale(0.975)';
    case 'slide':
      return direction === 'right'
        ? 'translate3d(26px, 0, 0)'
        : 'translate3d(-26px, 0, 0)';
    case 'zoom':
      return 'translate3d(0, 14px, 0) scale(0.94)';
    case 'none':
    default:
      return 'none';
  }
}

function getTransitionSpec(styleType: ScrollAnimationStyle): string {
  switch (styleType) {
    case 'curtain':
      return 'opacity 680ms cubic-bezier(0.22, 1, 0.36, 1), transform 760ms cubic-bezier(0.22, 1, 0.36, 1)';
    case 'slide':
      return 'opacity 520ms cubic-bezier(0.16, 1, 0.3, 1), transform 560ms cubic-bezier(0.16, 1, 0.3, 1)';
    case 'zoom':
      return 'opacity 460ms cubic-bezier(0.16, 1, 0.3, 1), transform 500ms cubic-bezier(0.16, 1, 0.3, 1)';
    case 'rise':
    default:
      return 'opacity 560ms cubic-bezier(0.16, 1, 0.3, 1), transform 600ms cubic-bezier(0.16, 1, 0.3, 1)';
  }
}

/**
 * Lightweight, compositor-only scroll choreography wrapper.
 * Renders immediately with zero animation when styleType === 'none',
 * disabled === true (e.g. embedded preview cards), or prefers-reduced-motion is set.
 */
export function ScrollReveal({
  styleType,
  delayMs = 0,
  direction = 'left',
  disabled = false,
  className,
  children,
}: ScrollRevealProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const isInactive = styleType === 'none' || disabled;
  const [revealed, setRevealed] = useState<boolean>(isInactive);

  useEffect(() => {
    if (isInactive) {
      setRevealed(true);
      return;
    }

    if (
      typeof window === 'undefined' ||
      typeof IntersectionObserver === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setRevealed(true);
      return;
    }

    const node = ref.current;
    if (!node) return;

    // Immediately reveal elements already within or above the initial viewport
    const rect = node.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.94) {
      setRevealed(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setRevealed(true);
            observer.disconnect();
            break;
          }
        }
      },
      {
        threshold: 0.06,
        rootMargin: '0px 0px -24px 0px',
      }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [isInactive, styleType]);

  if (isInactive) {
    return (
      <div data-scroll-animation="none" className={className}>
        {children}
      </div>
    );
  }

  return (
    <div
      ref={ref}
      data-scroll-animation={styleType}
      data-revealed={revealed ? 'true' : 'false'}
      style={{
        opacity: revealed ? 1 : 0,
        transform: revealed ? 'translate3d(0, 0, 0) scale(1)' : getHiddenTransform(styleType, direction),
        transition: getTransitionSpec(styleType),
        transitionDelay: revealed && delayMs > 0 ? `${delayMs}ms` : '0ms',
        willChange: revealed ? 'auto' : 'transform, opacity',
      }}
      className={className}
    >
      {children}
    </div>
  );
}
