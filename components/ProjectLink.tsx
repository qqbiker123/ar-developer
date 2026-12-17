import { useEffect, useRef, useState } from 'react';
import { projectPath, Lang } from '../lib/data';
import Icon from './Icon';

export default function ProjectLink({ lang, id }: { lang: Lang; id: string }) {
  const ru = lang === 'ru';
  const [copied, setCopied] = useState(false);
  const [fallback, setFallback] = useState('');
  const field = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2400);
    return () => clearTimeout(timer);
  }, [copied]);

  async function copy() {
    const path = projectPath(lang, id);
    const url = new URL(path, location.origin).href;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setFallback(url);
      requestAnimationFrame(() => {
        field.current?.focus();
        field.current?.select();
      });
    }
  }

  if (fallback) {
    return (
      <label className="manual-link">
        {ru ? 'Скопируйте ссылку вручную' : 'Copy this link manually'}
        <input ref={field} readOnly value={fallback} onFocus={(e) => e.target.select()} />
      </label>
    );
  }
  return (
    <button className="back copy-link" onClick={copy} aria-live="polite">
      <Icon name={copied ? 'check' : 'link'} size={18} />
      {copied ? (ru ? 'Скопировано' : 'Copied') : ru ? 'Копировать ссылку' : 'Copy link'}
    </button>
  );
}
