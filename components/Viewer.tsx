import { useEffect, useRef, useState } from 'react';
import { asset, Lang } from '../lib/data';
import Icon from './Icon';
import Modal from './Modal';

type Props = { lang: Lang; files: string[]; title: string; start?: number; onClose: () => void };
export default function Viewer({ lang, files, title, start = 0, onClose }: Props) {
  const ru = lang === 'ru';
  const [index, setIndex] = useState(start);
  const [zoom, setZoom] = useState(1);
  const stage = useRef<HTMLDivElement>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  function step(delta: number) {
    setZoom(1);
    setIndex((i) => (i + delta + files.length) % files.length);
  }
  useEffect(() => {
    function keys(e: KeyboardEvent) {
      if (zoom !== 1) return;
      if (e.key === 'ArrowRight') step(1);
      if (e.key === 'ArrowLeft') step(-1);
    }
    window.addEventListener('keydown', keys);
    return () => window.removeEventListener('keydown', keys);
  }, [zoom, files.length]);
  useEffect(() => {
    const el = stage.current!;
    el.scrollTo((el.scrollWidth - el.clientWidth) / 2, 0);
  }, [zoom, index]);
  return (
    <Modal kind="viewer" lang={lang} title={title} onClose={onClose}>
      <div
        ref={stage}
        className="zoom-stage"
        onTouchStart={(e) => {
          const t = e.touches[0];
          swipe.current = zoom === 1 && e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null;
        }}
        onTouchEnd={(e) => {
          const t = e.changedTouches[0];
          if (!swipe.current) return;
          const dx = t.clientX - swipe.current.x,
            dy = t.clientY - swipe.current.y;
          if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
          swipe.current = null;
        }}
      >
        <button
          style={{
            width: zoom * 100 + '%',
            height: zoom * 100 + '%',
            cursor: zoom === 1 ? 'zoom-in' : 'zoom-out',
          }}
          onClick={() => setZoom(zoom === 1 ? 2 : 1)}
          aria-label={ru ? 'Изменить масштаб' : 'Toggle zoom'}
        >
          <img draggable={false} src={asset('/work/' + files[index])} alt={title + ' ' + (index + 1)} />
        </button>
      </div>
      <div className="viewer-controls">
        <button
          className="round"
          disabled={zoom === 1}
          aria-label={ru ? 'Уменьшить' : 'Zoom out'}
          onClick={() => setZoom(zoom - 0.5)}
        >
          <Icon name="minus" />
        </button>
        <button onClick={() => setZoom(1)} aria-label={ru ? 'Сбросить масштаб' : 'Reset zoom'}>
          {zoom * 100}%
        </button>
        <button
          className="round"
          disabled={zoom >= 3}
          aria-label={ru ? 'Увеличить' : 'Zoom in'}
          onClick={() => setZoom(zoom + 0.5)}
        >
          <Icon name="plus" />
        </button>
        {files.length > 1 && <Pager lang={lang} index={index} count={files.length} step={step} />}
      </div>
    </Modal>
  );
}
export function Pager({
  lang,
  index,
  count,
  step,
}: {
  lang: Lang;
  index: number;
  count: number;
  step: (delta: number) => void;
}) {
  const ru = lang === 'ru';
  return (
    <div className="stepper">
      <button
        className="round"
        aria-label={ru ? 'Предыдущее изображение' : 'Previous image'}
        onClick={() => step(-1)}
      >
        <Icon name="prev" size={17} />
      </button>
      <span aria-live="polite">
        {index + 1} / {count}
      </span>
      <button
        className="round"
        aria-label={ru ? 'Следующее изображение' : 'Next image'}
        onClick={() => step(1)}
      >
        <Icon name="next" size={17} />
      </button>
    </div>
  );
}
