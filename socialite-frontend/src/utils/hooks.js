// Custom React Hooks
import { useState, useEffect, useRef } from 'react';

// Hook for debouncing values (search, etc.)
export const useDebounce = (value, delay = 500) => {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
};

// Hook for IntersectionObserver-based infinite scrolling
export const useInfiniteScroll = (onLoadMore, { hasMore, loading, threshold = 0.1 } = {}) => {
  const sentinelRef = useRef(null);
  const callbackRef = useRef(onLoadMore);
  callbackRef.current = onLoadMore;

  useEffect(() => {
    if (loading || !hasMore) return;

    const targetNode = sentinelRef.current;
    if (!targetNode || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          callbackRef.current();
        }
      },
      { threshold }
    );

    observer.observe(targetNode);
    return () => {
      observer.unobserve(targetNode);
    };
  }, [hasMore, loading, threshold]);

  return sentinelRef;
};

// Respect user OS reduced-motion setting for accessible motion
export const usePrefersReducedMotion = () => {
  const [prefersReduced, setPrefersReduced] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e) => setPrefersReduced(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  return prefersReduced;
};
