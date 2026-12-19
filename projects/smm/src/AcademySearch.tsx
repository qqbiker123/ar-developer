import { useEffect, useRef, useState } from "react";
import { Bookmark, Search, X, ArrowRight } from "lucide-react";
import { lessons } from "./data/curriculum";
import { glossary } from "./data/practice";
import type { State } from "./types";

const normalize = (text: string) => text.toLowerCase().replaceAll("ё", "е").trim();
type Filter = "all" | "bookmarks" | "drafts";

export default function AcademySearch({
  state, start, reference,
}: {
  state: State;
  start: (id: number) => void;
  reference: (term: string) => void;
}) {
  const panel = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const open = () => {
    panel.current?.showModal();
    input.current?.focus();
  };
  useEffect(() => {
    const shortcut = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.code === "KeyK" && !e.altKey &&
          !document.querySelector(".sidebar.open")) {
        e.preventDefault();
        open();
      }
    };
    document.addEventListener("keydown", shortcut);
    return () => document.removeEventListener("keydown", shortcut);
  }, []);

  const key = normalize(query);
  const words = key.split(/\s+/);
  const number = /^(?:урок\s*)?№?\s*(\d+)$/.exec(key);
  const matches = (value: string) => {
    const text = normalize(value);
    return words.every((word) => text.includes(word));
  };
  const terms = filter === "all" && key && !number
    ? glossary.filter((g) => matches(g.join(" ")))
    : [];
  const found = lessons.filter((lesson) => {
    const w = state.works[lesson.id];
    if (filter === "bookmarks" && !w?.bookmark) return false;
    if (filter === "drafts" && (!w?.draft.trim() || w.complete)) return false;
    if (number) return lesson.id === Number(number[1]);
    return matches([lesson.title, lesson.goal, lesson.task, w?.note].join(" "));
  });
  const resultCount = terms.length + found.length;
  const choose = (fn: () => void) => {
    panel.current?.close();
    fn();
  };
  return (
    <>
      <button className="search-trigger" aria-haspopup="dialog"
        aria-keyshortcuts="Control+k Meta+k" aria-label="Поиск уроков и терминов" onClick={open}>
        <Search size={19} aria-hidden="true" />
        <span>Найти в академии</span>
      </button>
      <dialog className="academy-search" ref={panel} aria-labelledby="finder-title"
        onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}
        onClose={() => { setQuery(""); setFilter("all"); }}>
        <div className="finder-head">
          <div className="row-between">
            <h2 id="finder-title">Поиск по академии</h2>
            <button className="icon-button" aria-label="Закрыть поиск"
              onClick={() => panel.current?.close()}><X size={21}/></button>
          </div>
          <input ref={input} aria-label="Номер урока, тема, термин или заметка"
            type="search" enterKeyHint="search" value={query} placeholder="Номер урока, тема или заметка"
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                e.preventDefault();
                panel.current?.close();
              }
              if (e.key === "Enter" && !e.nativeEvent.isComposing && key) {
                e.preventDefault();
                panel.current?.querySelector<HTMLButtonElement>(".finder-results button")?.click();
              }
            }}/>
          <div className="filter-tabs" role="group" aria-label="Раздел поиска">
            {([["all", "Все"], ["bookmarks", "Закладки"], ["drafts", "Черновики"]] as const)
              .map(([value, name]) =>
                <button key={value} aria-pressed={filter === value}
                  className={filter === value ? "active" : ""}
                  onClick={() => setFilter(value)}>{name}</button>)}
          </div>
          <p role="status">{resultCount ? "Найдено материалов · " + resultCount :
            key ? "Совпадений нет. Измени запрос или выбери другой раздел." :
            filter === "bookmarks" ? "Добавь урок в закладки кнопкой рядом с названием." :
            "Здесь появятся незавершённые практические работы."}</p>
        </div>
        <div className="finder-results" key={filter + key}>
          {terms.map(([label, details]) =>
            <button key={label} onClick={() => choose(() => reference(label))}>
              <span><small>Справочник</small><strong>{label}</strong>{details}</span>
              <ArrowRight size={17} aria-hidden="true"/>
            </button>)}
          {found.map((lesson) => {
            const w = state.works[lesson.id];
            return (
              <button key={lesson.id} onClick={() => choose(() => start(lesson.id))}>
                <span>
                  <small>Урок {lesson.id} · Модуль {lesson.module}
                    {w?.complete ? " · Завершён" : w?.draft ? " · Черновик" : ""}
                  </small>
                  <strong>{lesson.title}</strong>
                  {key && w?.note && matches(w.note) && <span className="note-hit">В заметках · {w.note}</span>}
                </span>
                {w?.bookmark ? <Bookmark size={17} aria-label="В закладках" /> : <ArrowRight size={17} aria-hidden="true"/>}
              </button>
            );
          })}
        </div>
      </dialog>
    </>
  );
}
