import { useEffect, useLayoutEffect, useRef } from 'react';

// После изменения фильтра карточки стартуют с предыдущих координат.
const useBeforePaint = typeof window === 'undefined' ? useEffect : useLayoutEffect;
export function useReorder(ids: string) {
  const grid = useRef<HTMLDivElement>(null);
  const previous = useRef(new Map<string, { x: number; y: number }>());
  useBeforePaint(() => {
    const container = grid.current!;
    const positions = new Map<string, { x: number; y: number }>();
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cards = Array.from(container.querySelectorAll<HTMLElement>('article'));
    for (const card of cards) {
      card.getAnimations().forEach((a) => a.cancel());
      positions.set(card.id, { x: card.offsetLeft, y: card.offsetTop });
    }
    if (!reduced && previous.current.size) {
      for (const card of cards) {
        const old = previous.current.get(card.id);
        const box = positions.get(card.id)!;
        const start =
          old && Math.abs(old.y - box.y) < window.innerHeight
            ? { transform: 'translate(' + (old.x - box.x) + 'px,' + (old.y - box.y) + 'px)' }
            : { opacity: 0, transform: 'translateY(12px)' };
        card.animate([start, { opacity: 1, transform: 'none' }], {
          duration: 330,
          easing: 'cubic-bezier(.16,1,.3,1)',
        });
      }
    }
    previous.current = positions;
  }, [ids]);
  return grid;
}
