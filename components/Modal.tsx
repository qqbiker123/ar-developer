import { useEffect, useRef, ReactNode } from 'react';
import { Lang } from '../lib/data';
import Icon from './Icon';

type Props = { lang: Lang; title: string; children: ReactNode; onClose: () => void; kind: string };
export default function Modal({ lang, title, children, onClose, kind }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    dialog.querySelector<HTMLInputElement>('[data-focus]')?.focus();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      className={kind}
      onClose={(e) => {
        if (!e.currentTarget.open) onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) e.currentTarget.close();
      }}
    >
      <div>
        <div className="dialog-top">
          <h2>{title}</h2>
          <button
            type="button"
            className="round close"
            aria-label={lang === 'ru' ? 'Закрыть' : 'Close'}
            onClick={() => ref.current?.close()}
          >
            <Icon name="close" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
