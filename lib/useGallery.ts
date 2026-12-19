import { useEffect, useState } from 'react';
import { Group, projects } from './data';

export type Category = 'all' | Group;
const initial = { filter: 'all' as Category, skill: '', query: '', onlySaved: false };
const storageKey = 'ar.saved.v1';

function readBookmarks(): string[] {
  const ids = JSON.parse(localStorage.getItem(storageKey) || '[]');
  return projects.filter((p) => Array.isArray(ids) && ids.includes(p.id)).map((p) => p.id);
}

// Search and view belong to this tab. Bookmarks are shared across languages and tabs.
export function useGallery() {
  const [criteria, setCriteria] = useState(initial);
  const [compact, setCompact] = useState(false);
  const [saved, setSaved] = useState<string[]>([]);
  const [temporary, setTemporary] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const prev = JSON.parse(sessionStorage.getItem('ar.gallery') || '{}');
      setCriteria({
        query: typeof prev.query === 'string' ? prev.query : '',
        filter: ['web', 'learn', 'mac', 'tools'].includes(prev.filter) ? prev.filter : 'all',
        onlySaved: prev.onlySaved === true,
        skill: projects.some((p) => p.tech.includes(prev.skill)) ? prev.skill : '',
      });
      setCompact(prev.compact === true);
    } catch {}
    const url = new URL(location.href);
    if (url.searchParams.has('tools')) {
      setCriteria({ ...initial, filter: 'tools' });
      setCompact(false);
      url.searchParams.delete('tools');
      history.replaceState(history.state, '', url.href);
    }
    setLoaded(true);

    function sync(event?: StorageEvent) {
      if (event?.key && event.key !== storageKey) return;
      try {
        setSaved(readBookmarks());
        setTemporary(false);
      } catch {
        setTemporary(true);
      }
    }
    sync();
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      sessionStorage.setItem('ar.gallery', JSON.stringify({ ...criteria, compact }));
    } catch {}
  }, [loaded, criteria, compact]);

  function save(id: string) {
    let current = saved;
    if (!temporary) {
      try {
        current = readBookmarks();
      } catch {}
    }
    const next = saved.includes(id)
      ? current.filter((value) => value !== id)
      : Array.from(new Set([...current, id]));
    setSaved(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      setTemporary(false);
    } catch {
      setTemporary(true);
    }
  }

  return {
    ...criteria,
    compact,
    setCompact,
    saved,
    save,
    temporary,
    reset: () => setCriteria(initial),
    selectSkill: (skill: string) => setCriteria({ ...initial, skill }),
    setFilter: (filter: Category) => setCriteria({ ...initial, filter, query: criteria.query }),
    setQuery: (query: string) => setCriteria({ ...criteria, query }),
    toggleSaved: () => setCriteria({ ...initial, onlySaved: !criteria.onlySaved }),
  };
}
