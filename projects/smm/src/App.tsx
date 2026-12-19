import { useEffect, useRef, useState } from "react";
import type { Dispatch, SetStateAction, ReactNode } from "react";
import {
  ArrowRight,
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  BookOpen,
  Bookmark,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Download,
  ExternalLink,
  FileText,
  FlaskConical,
  GraduationCap,
  LayoutDashboard,
  ListChecks,
  MessageCircle,
  Monitor,
  Moon,
  MoreHorizontal,
  Play,
  Plus,
  Printer,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  Target,
  Trash2,
  Upload,
  X,
  BriefcaseBusiness,
  BarChart3,
  Bell,
  CalendarDays,
  PanelLeft,
  Leaf,
  NotebookPen,
  FolderOpen,
} from "lucide-react";
import type { Exercise, Lesson, PortfolioPiece, State, Work } from "./types";
import {
  canComplete,
  checkExercise,
  download,
  emptyWork,
  escapeHTML,
  newState,
  rate,
  readState,
  toCSV,
  validateBackup,
  writeState,
} from "./core";
import { lessonById, lessons, modules, sourceLinks } from "./data/curriculum";
import {
  engagements,
  glossary,
  portfolioTitles,
  posts,
  realSteps,
  scenarios,
  summarize,
  tasks,
  templates,
} from "./data/practice";
import AcademySearch from "./AcademySearch";
const fmt = (n: number, d = 0) =>
  n.toLocaleString("ru-RU", { maximumFractionDigits: d });
const navs = [
  ["home", "Главная", LayoutDashboard],
  ["course", "Мой курс", BookOpen],
  ["practice", "Практика", NotebookPen],
  ["simulator", "Рабочий тренажёр", Monitor],
  ["lab", "Аналитическая лаборатория", BarChart3],
  ["projects", "Учебные проекты", FolderOpen],
  ["portfolio", "Моё портфолио", BriefcaseBusiness],
  ["reference", "Справочник", Search],
] as const;
const getRoute = () => location.hash.slice(2) || "home";
function go(path: string) {
  if (getRoute() === path) {
    window.scrollTo(0, 0);
  } else location.hash = "/" + path;
}
const Tag = ({
  children,
  tone = "blue",
}: {
  children: ReactNode;
  tone?: string;
}) => <span className={"tag " + tone}>{children}</span>;
const Progress = ({ value }: { value: number }) => (
  <div
    className="progress"
    role="progressbar"
    aria-label="Прогресс"
    aria-valuenow={Math.round(value)}
    aria-valuemin={0}
    aria-valuemax={100}
  >
    <i style={{ width: Math.min(100, value) + "%" }} />
  </div>
);
function SectionTitle({
  title,
  sub,
  action,
}: {
  title: string;
  sub?: string;
  action?: ReactNode;
}) {
  return (
    <div className="section-title">
      <div>
        <h2>{title}</h2>
        {sub && <p>{sub}</p>}
      </div>
      {action}
    </div>
  );
}
function Empty({
  title,
  text,
  action,
}: {
  title: string;
  text: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty">
      <NotebookPen size={30} />
      <h2>{title}</h2>
      <p>{text}</p>
      {action}
    </div>
  );
}
function DeskArt() {
  return (
    <svg className="desk-art" viewBox="0 0 400 280" aria-hidden="true">
      <defs>
        <filter id="shadow">
          <feDropShadow
            dx="0"
            dy="12"
            stdDeviation="10"
            floodColor="#7592c7"
            floodOpacity=".16"
          />
        </filter>
      </defs>
      <ellipse cx="212" cy="239" rx="153" ry="20" fill="#c6d9fc" opacity=".4" />
      <g transform="rotate(-8 200 120)">
        <rect
          x="72"
          y="41"
          width="245"
          height="167"
          rx="15"
          fill="white"
          filter="url(#shadow)"
        />
        <rect x="72" y="41" width="245" height="30" rx="15" fill="#e5edff" />
        <circle cx="90" cy="56" r="3" fill="#87a5df" />
        <circle cx="101" cy="56" r="3" fill="#87a5df" />
        <circle cx="112" cy="56" r="3" fill="#87a5df" />
        <rect x="91" y="86" width="105" height="99" rx="8" fill="#edf4e6" />
        <ellipse cx="143" cy="136" rx="38" ry="32" fill="#fff" />
        <ellipse cx="143" cy="136" rx="30" ry="25" fill="#f2e6c9" />
        <path
          d="M121 132q21-27 39 0t-35 10 34-7"
          fill="none"
          stroke="#ddaa5c"
          strokeWidth="5"
        />
        <path d="m133 115 12 7-9 8m18 9 9 6-13 5" fill="#6b9555" />
        <circle cx="125" cy="145" r="5" fill="#df765d" />
        <rect x="210" y="91" width="84" height="8" rx="4" fill="#26437a" />
        <rect x="210" y="109" width="62" height="5" rx="2" fill="#d3dff2" />
        <rect x="210" y="120" width="76" height="5" rx="2" fill="#d3dff2" />
        <rect x="210" y="145" width="64" height="22" rx="7" fill="#2f69ed" />
      </g>
      <g transform="rotate(9 284 193)" filter="url(#shadow)">
        <rect x="229" y="151" width="117" height="75" rx="12" fill="#fff" />
        <rect x="242" y="164" width="28" height="28" rx="9" fill="#e5f4ed" />
        <path
          d="m249 178 5 5 9-11"
          fill="none"
          stroke="#4d9e79"
          strokeWidth="3"
        />
        <rect x="278" y="169" width="51" height="5" rx="2" fill="#8ea3c6" />
        <rect x="278" y="180" width="37" height="4" rx="2" fill="#d4dff2" />
        <rect x="242" y="204" width="87" height="5" rx="2" fill="#e1e9f8" />
      </g>
      <g transform="rotate(-15 61 198)">
        <rect x="34" y="159" width="74" height="62" rx="13" fill="#336def" />
        <path
          d="m53 187 12 9 24-23"
          fill="none"
          stroke="white"
          strokeWidth="5"
          strokeLinecap="round"
        />
      </g>
      <path d="m340 58 4 11 11 4-11 4-4 11-4-11-11-4 11-4Z" fill="#91b2f5" />
      <circle cx="46" cy="105" r="5" fill="#a6c2f8" />
      <circle cx="328" cy="125" r="4" fill="#a6c2f8" />
    </svg>
  );
}
export default function App() {
  const [state, setState] = useState<State | null>(null),
    [route, setRoute] = useState(getRoute),
    [saveStatus, setSaveStatus] = useState("loading"),
    [toast, setToast] = useState(""),
    [mobile, setMobile] = useState(false),
    [moduleId, setModuleId] = useState(1),
    [term, setTerm] = useState({ value: "", revision: 0 }),
    [notifications, setNotifications] = useState(false);
  const queue = useRef(Promise.resolve()),
    writeRevision = useRef(0),
    initial = useRef(true),
    toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  function notify(s: string) {
    setToast(s);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 4500);
  }
  useEffect(() => {
    let active = true;
    readState()
      .then((s) => {
        if (active) {
          setState(s);
          setSaveStatus("saved");
        }
      })
      .catch(() => {
        if (active) {
          setState(newState());
          setSaveStatus("error");
        }
      });
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    const h = () => {
      setRoute(getRoute());
      setMobile(false);
      setNotifications(false);
      if (getRoute() !== "reference") setTerm({ value: "", revision: 0 });
      window.scrollTo(0, 0);
      requestAnimationFrame(() => document.getElementById("main")?.focus({ preventScroll: true }));
    };
    window.addEventListener("hashchange", h);
    return () => window.removeEventListener("hashchange", h);
  }, []);
  useEffect(() => {
    if (!state) return;
    document.documentElement.dataset.theme = state.theme;
    if (initial.current) {
      initial.current = false;
      return;
    }
    setSaveStatus("saving");
    const revision = ++writeRevision.current;
    const timer = setTimeout(() => {
      queue.current = queue.current
        .catch(() => {})
        .then(() => writeState(state))
        .then(() => {
          if (revision === writeRevision.current) setSaveStatus("saved");
        })
        .catch(() => {
          if (revision === writeRevision.current) setSaveStatus("error");
        });
    }, 250);
    return () => clearTimeout(timer);
  }, [state]);
  useEffect(() => {
    if (!state) return;
    const h = (e: BeforeUnloadEvent) => {
      if (saveStatus === "saving" || saveStatus === "error") {
        e.preventDefault();
      }
    };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [state, saveStatus]);
  useEffect(() => {
    if (!mobile && !notifications) return;
    const narrow = matchMedia("(max-width: 760px)");
    const closeMenu = () => {
      setMobile(false);
      requestAnimationFrame(() => document.querySelector<HTMLButtonElement>(".menu")?.focus({ preventScroll: true }));
    };
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape") mobile ? closeMenu() : setNotifications(false);
    };
    const outside = (e: Event) => {
      if (!(e.target as Element).closest(".notify-wrap")) setNotifications(false);
    };
    if (mobile) document.querySelector<HTMLButtonElement>(".close-sidebar")?.focus();
    narrow.addEventListener("change", closeMenu);
    window.addEventListener("keydown", close);
    document.addEventListener("pointerdown", outside);
    return () => {
      narrow.removeEventListener("change", closeMenu);
      window.removeEventListener("keydown", close);
      document.removeEventListener("pointerdown", outside);
    };
  }, [mobile, notifications]);
  if (!state)
    return (
      <main className="boot">
        <GraduationCap size={40} />
        <h1>SMM Academy</h1>
        <p>Открываем вашу учебную тетрадь…</p>
      </main>
    );
  const update: Dispatch<SetStateAction<State>> = (value) =>
    setState((prev) => {
      const next = typeof value === "function" ? value(prev!) : value;
      return { ...next, updatedAt: new Date().toISOString() };
    });
  const work = (id: number) => state.works[id] ?? emptyWork();
  const patch = (id: number, changes: Partial<Work>) =>
    update((s) => ({
      ...s,
      works: {
        ...s.works,
        [id]: { ...(s.works[id] ?? emptyWork()), ...changes },
      },
    }));
  const done = lessons.filter((l) => work(l.id).complete).length,
    pct = rate(done, 60);
  const current = work(state.lastLesson).complete
    ? (lessons.find((l) => !work(l.id).complete) ?? lessons[59])
    : lessonById(state.lastLesson);
  const startLesson = (id: number) => {
    update((s) => ({ ...s, lastLesson: id }));
    setModuleId(lessonById(id).module);
    go("lesson/" + id);
  };
  const heading =
    navs.find((n) => n[0] === route)?.[1] ??
    (route.startsWith("lesson") ? "Мой курс" : "Настройки");
  const pending = lessons.filter(
    (l) => work(l.id).draft && !work(l.id).complete,
  );
  return (
    <div className="app">
      <a
        className="skip"
        inert={mobile}
        href="#main"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById("main")?.focus();
          document.getElementById("main")?.scrollIntoView();
        }}
      >
        К содержимому
      </a>
      <aside aria-label="Разделы академии" id="course-menu" className={"sidebar " + (mobile ? "open" : "")}
        onClick={(e) => { if ((e.target as Element).closest("a")) setMobile(false); }}>
        <button className="icon-button close-sidebar" aria-label="Закрыть меню"
          onClick={() => {
            setMobile(false);
            requestAnimationFrame(() => document.querySelector<HTMLButtonElement>(".menu")?.focus({ preventScroll: true }));
          }}><X size={21}/></button>
        <a href="#/home" className="brand">
          <span>
            <GraduationCap size={25} />
          </span>
          <strong>
            SMM<span>Academy</span>
          </strong>
        </a>
        <a
          className="back-to-portfolio"
          data-portfolio-back=""
          href={import.meta.env.MODE === "portfolio" ? "../" : "https://qqbiker123.github.io/ar-developer/#projects"}
        >
          <ArrowLeft size={16}/> Все проекты
        </a>
        <nav aria-label="Основное меню">
          {navs.map(([id, label, Icon]) => (
            <a
              className={
                route === id || (id === "course" && route.startsWith("lesson"))
                  ? "active"
                  : ""
              }
              aria-current={route === id ? "page" : undefined}
              href={"#/" + id}
              key={id}
            >
              <Icon size={19} />
              <span>{label}</span>
              {id === "course" && <small>60</small>}
            </a>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="mini-journey">
            <span className="icon-box blue">
              <Sparkles size={18} />
            </span>
            <strong>
              Новая профессия —<br />в твоём темпе
            </strong>
            <p>Шаг за шагом. Без спешки.</p>
            <Progress value={pct} />
            <small>{done} из 60 уроков пройдено</small>
          </div>
          <a className="settings-link" href="#/settings">
            <Settings size={18} />
            Настройки и копии
          </a>
          <div className="offline">
            <span />
            Данные в браузере
          </div>
        </div>
      </aside>
      {mobile && (
        <button
          aria-hidden="true" tabIndex={-1}
          className="scrim"
          onClick={() => setMobile(false)}
        />
      )}
      <div className="main-shell" inert={mobile}>
        <header className="topbar">
          <div className="crumb">
            <button
              className="icon-button menu"
              aria-label="Открыть меню"
              aria-controls="course-menu" aria-expanded={mobile}
              onClick={() => setMobile(!mobile)}
            >
              <PanelLeft size={20} />
            </button>
            <span>Моё обучение</span>
            <ChevronRight size={14} />
            <strong>{heading}</strong>
          </div>
          <div className="top-actions">
            <AcademySearch state={state} start={startLesson}
              reference={(value) => {
                setTerm((t) => ({ value, revision: t.revision + 1 }));
                go("reference");
              }}/>
            <span
              className={
                "save-status " + (saveStatus === "error" ? "danger" : "")
              }
              title="Данные хранятся в этом браузере"
            >
              {saveStatus === "saved" ? (
                <ShieldCheck size={15} />
              ) : (
                <Clock size={15} />
              )}
              <span>
                {saveStatus === "saved"
                  ? "Сохранено в браузере"
                  : saveStatus === "error"
                    ? "Ошибка сохранения"
                    : "Сохраняем…"}
              </span>
            </span>
            <button
              className="icon-button"
              aria-label={
                state.theme === "light"
                  ? "Включить тёмную тему"
                  : "Включить светлую тему"
              }
              onClick={() =>
                update((s) => ({
                  ...s,
                  theme: s.theme === "light" ? "dark" : "light",
                }))
              }
            >
              {state.theme === "light" ? <Moon size={19} /> : <Sun size={19} />}
            </button>
            <div className="notify-wrap">
              <button
                className="icon-button"
                aria-label="Незавершённые задания" aria-expanded={notifications}
                onClick={() => setNotifications(!notifications)}
              >
                <Bell size={19} />
                {pending.length > 0 && <i />}
              </button>
              {notifications && (
                <div className="notifications">
                  <strong>Твои напоминания</strong>
                  {pending.length ? (
                    pending.map((l) => (
                      <button
                        key={l.id}
                        onClick={() => {
                          startLesson(l.id);
                          setNotifications(false);
                        }}
                      >
                        Черновик: {l.title}
                        <ArrowRight size={14} />
                      </button>
                    ))
                  ) : (
                    <p>
                      Сейчас нет незавершённых работ. Можно спокойно начать
                      новый урок.
                    </p>
                  )}
                </div>
              )}
            </div>
            <div className="avatar" title="Личное обучение без аккаунта">
              Я
            </div>
          </div>
        </header>
        {saveStatus === "error" && (
          <div className="save-error" role="alert">
            Не удалось записать изменения в браузер. Скачайте копию, чтобы
            сохранить работу.
            <button
              onClick={() =>
                download(
                  "smm-academy-backup.json",
                  JSON.stringify({ app: "smm-academy", state }),
                )
              }
            >
              Скачать текущие данные
            </button>
            <button onClick={() => update((s) => ({ ...s }))}>
              Повторить запись
            </button>
          </div>
        )}
        <main
          id="main"
          tabIndex={-1}
          className={
            "content " + (route.startsWith("lesson") ? "lesson-content" : "")
          }
        >
          {route === "home" ? (
            <>
              <div className="page-heading">
                <div>
                  <h1>
                    Учиться, чтобы делать<span className="blue-dot">.</span>
                  </h1>
                  <p>
                    От первого поста — к осмысленной работе в SMM. В твоём
                    темпе.
                  </p>
                </div>
                <span className="week-pill">
                  <CalendarDays size={17} />
                  Неделя {Math.min(12, Math.floor(done / 5) + 1)} из 12
                </span>
              </div>
              <div className="dashboard-hero">
                <div className="hero-main">
                  <div className="hero-copy">
                    <Tag>ТВОЙ СЛЕДУЮЩИЙ ШАГ</Tag>
                    <h2>
                      {done === 0 && current.id === 1
                        ? "Большая профессия начинается с малого"
                        : current.title}
                    </h2>
                    <p>
                      {done === 0 && current.id === 1
                        ? "Познакомься с SMM и попробуй первую рабочую задачу для ресторана «Базилик»."
                        : current.goal}
                    </p>
                    <div className="meta">
                      <span>
                        <BookOpen size={15} />
                        Модуль {current.module} · Урок {current.id}
                      </span>
                      <span>
                        <Clock size={15} />
                        ~2 часа с практикой
                      </span>
                    </div>
                    <button
                      className="primary"
                      onClick={() => startLesson(current.id)}
                    >
                      {done === 0 && current.id === 1 && !work(current.id).draft
                        ? "Начать обучение"
                        : "Продолжить обучение"}
                      <ArrowRight size={17} />
                    </button>
                    <small>Можно начать с 20 минут — место сохраним.</small>
                  </div>
                  <DeskArt />
                </div>
                <div className="overall card">
                  <div className="row-between">
                    <h3>Твой прогресс</h3>
                    <span className="tiny-icon">
                      <Target size={18} />
                    </span>
                  </div>
                  <div
                    className="ring"
                    style={{
                      background: `conic-gradient(var(--blue) ${pct * 3.6}deg,var(--line) 0)`,
                    }}
                  >
                    <div>
                      <strong>
                        {Math.round(pct)}
                        <small>%</small>
                      </strong>
                      <span>пути пройдено</span>
                    </div>
                  </div>
                  <p>
                    <strong>{done}</strong> из 60 уроков завершено
                  </p>
                  <div className="gentle">
                    <Leaf size={16} />
                    {done
                      ? "Каждая работа — новый опыт."
                      : "У каждого эксперта был первый урок."}
                  </div>
                </div>
              </div>
              <div className="stat-grid">
                <div className="stat card">
                  <span className="icon-box blue">
                    <BookOpen size={21} />
                  </span>
                  <div>
                    <strong>12 модулей</strong>
                    <p>По 5 уроков в неделю</p>
                  </div>
                </div>
                <div className="stat card">
                  <span className="icon-box teal">
                    <BriefcaseBusiness size={21} />
                  </span>
                  <div>
                    <strong>3 проекта</strong>
                    <p>Два учебных и план практики</p>
                  </div>
                </div>
                <div className="stat card">
                  <span className="icon-box purple">
                    <Clock size={21} />
                  </span>
                  <div>
                    <strong>~120 часов</strong>
                    <p>По 2 часа в будни</p>
                  </div>
                </div>
              </div>
              <div className="dashboard-grid">
                <section>
                  <SectionTitle
                    title="Твоя программа"
                    sub="Понятный маршрут. Практика на каждом шаге."
                    action={
                      <a className="text-link" href="#/course">
                        Весь курс
                        <ArrowRight size={15} />
                      </a>
                    }
                  />
                  <div className="module-preview">
                    {modules.slice(0, 3).map((m) => (
                      <button
                        className="module-line card"
                        key={m.id}
                        onClick={() => {
                          setModuleId(m.id);
                          go("course");
                        }}
                      >
                        <span className={"module-number " + m.color}>
                          {String(m.id).padStart(2, "0")}
                        </span>
                        <div>
                          <span className="overline">
                            НЕДЕЛЯ {m.id} · 5 УРОКОВ
                          </span>
                          <h3>{m.title}</h3>
                          <p>{m.description}</p>
                          <Progress
                            value={
                              lessons.filter(
                                (l) => l.module === m.id && work(l.id).complete,
                              ).length * 20
                            }
                          />
                        </div>
                        <ChevronRight size={19} />
                      </button>
                    ))}
                  </div>
                  <div className="skill-card card">
                    <SectionTitle
                      title="Навыки в процессе"
                      action={
                        <a href="#/portfolio" className="text-link">
                          Мои работы
                          <ArrowRight size={14} />
                        </a>
                      }
                    />
                    {modules.slice(0, 4).map((m) => (
                      <div className="skill-row" key={m.id}>
                        <span>{m.skill}</span>
                        <Progress
                          value={
                            lessons.filter(
                              (l) => l.module === m.id && work(l.id).complete,
                            ).length * 20
                          }
                        />
                        <small>
                          {
                            lessons.filter(
                              (l) => l.module === m.id && work(l.id).complete,
                            ).length
                          }
                          /5
                        </small>
                      </div>
                    ))}
                    <small className="muted">
                      Пройденные уроки отражают учебный прогресс. Подтверждения
                      навыков — в портфолио.
                    </small>
                  </div>
                </section>
                <aside className="right-stack">
                  <div className="card next-work">
                    <SectionTitle title="Ближайшая практика" />
                    <span className="icon-box orange">
                      <FileText size={22} />
                    </span>
                    <h3>{current.task}</h3>
                    <p>
                      Учебный ресторан «Базилик» · можно сохранить черновик и
                      вернуться позже.
                    </p>
                    <button
                      className="secondary wide"
                      onClick={() => startLesson(current.id)}
                    >
                      Открыть задание
                      <ArrowRight size={15} />
                    </button>
                  </div>
                  <div className="sim-teaser">
                    <Tag tone="teal">БЕЗОПАСНО ПРОБОВАТЬ</Tag>
                    <div className="chat-dots">
                      <MessageCircle size={32} />
                      <span>Привет! Есть рабочая задача 👋</span>
                    </div>
                    <h3>
                      Почувствуй себя
                      <br />
                      SMM-менеджером
                    </h3>
                    <p>
                      Задачи от команды, комментарии гостей и решения с
                      последствиями.
                    </p>
                    <a href="#/simulator" className="text-link">
                      В рабочий тренажёр
                      <ArrowRight size={16} />
                    </a>
                  </div>
                  <div className="card review-card">
                    <h3>
                      <Bookmark size={17} />
                      Вернуться и повторить
                    </h3>
                    {lessons
                      .filter(
                        (l) =>
                          work(l.id).bookmark ||
                          (work(l.id).quizFeedback && !work(l.id).quizPassed),
                      )
                      .slice(0, 3)
                      .map((l) => (
                        <button
                          className="review-link"
                          key={l.id}
                          onClick={() => startLesson(l.id)}
                        >
                          {l.title}
                          <ChevronRight size={15} />
                        </button>
                      ))}
                    {!lessons.some(
                      (l) =>
                        work(l.id).bookmark ||
                        (work(l.id).quizFeedback && !work(l.id).quizPassed),
                    ) && (
                      <p>
                        Сохраняй уроки в закладки. Здесь появятся темы для
                        короткого повторения.
                      </p>
                    )}
                  </div>
                </aside>
              </div>
              <footer className="page-footer">
                <Leaf size={15} />
                Не нужно знать всё сразу. Достаточно следующего шага.
                <span>60 уроков с материалами · 12 модулей</span>
              </footer>
            </>
          ) : route === "course" ? (
            <Course state={state} start={startLesson} open={moduleId} setOpen={setModuleId} />
          ) : route.startsWith("lesson/") ? (
            <LessonView
              key={route}
              lesson={lessonById(Number(route.split("/")[1]))}
              state={state}
              work={work(Number(route.split("/")[1]))}
              patch={patch}
              update={update}
              start={startLesson}
              notify={notify}
            />
          ) : route === "practice" ? (
            <Practice state={state} start={startLesson} />
          ) : route === "simulator" ? (
            <Simulator state={state} update={update} />
          ) : route === "lab" ? (
            <Lab state={state} update={update} notify={notify} />
          ) : route === "projects" ? (
            <Projects state={state} update={update} start={startLesson} />
          ) : route === "portfolio" ? (
            <Portfolio state={state} update={update} notify={notify} />
          ) : route === "reference" ? (
            <Reference key={term.revision} value={term.value} />
          ) : route === "settings" ? (
            <SettingsView state={state} update={update} notify={notify} />
          ) : (
            <Empty
              title="Страница не найдена"
              text="Все материалы доступны в разделе курса."
              action={
                <a className="primary" href="#/course">
                  К программе
                </a>
              }
            />
          )}
        </main>
      </div>
      {toast && (
        <div className="toast" role="status">
          <CheckCircle2 size={19} />
          {toast}
        </div>
      )}
    </div>
  );
}
function Course({
  state, start, open, setOpen
}: {
  state: State;
  start: (id: number) => void;
  open: number;
  setOpen: (id: number) => void;
}) {
  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">12 НЕДЕЛЬ · 60 УРОКОВ · ~120 ЧАСОВ</span>
          <h1>Твоя программа</h1>
          <p>
            Рекомендуем идти по порядку. Каждый урок доступен в любой момент.
          </p>
        </div>
        <Tag tone="teal">Все 60 уроков с материалами</Tag>
      </div>
      <div className="course-grid">
        {modules.map((m) => {
          const ls = lessons.filter((l) => l.module === m.id),
            count = ls.filter((l) => state.works[l.id]?.complete).length;
          return (
            <section
              className={
                "card module-card " + (open === m.id ? "expanded" : "")
              }
              key={m.id}
            >
              <button
                className="module-toggle"
                onClick={() => setOpen(open === m.id ? 0 : m.id)}
                aria-expanded={open === m.id}
              >
                <span className={"module-number " + m.color}>
                  {String(m.id).padStart(2, "0")}
                </span>
                <div>
                  <span className="overline">НЕДЕЛЯ {m.id} · ~10 ЧАСОВ</span>
                  <h2>{m.title}</h2>
                  <p>{m.description}</p>
                </div>
                <ChevronDown size={19} />
              </button>
              <div className="module-progress">
                <Progress value={count * 20} />
                <small>{count} из 5</small>
              </div>
              {open === m.id && (
                <div className="lesson-list">
                  {ls.map((l) => (
                    <button key={l.id} onClick={() => start(l.id)}>
                      <span
                        className={
                          "lesson-status " +
                          (state.works[l.id]?.complete ? "done" : "")
                        }
                      >
                        {state.works[l.id]?.complete ? (
                          <Check size={16} />
                        ) : (
                          l.id
                        )}
                      </span>
                      <div>
                        <strong>{l.title}</strong>
                        <small>
                          {state.works[l.id]?.complete
                            ? "Завершён"
                            : state.works[l.id]?.draft
                              ? "Есть черновик"
                              : "Теория · упражнение · практика"}{" "}
                          · ~2 часа
                        </small>
                      </div>
                      <ArrowRight size={17} />
                    </button>
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </>
  );
}
function ExerciseView({
  ex,
  onResult,
  passed,
  feedback,
  savedAnswer,
}: {
  ex: Exercise;
  onResult: (b: boolean, f: string, value: unknown) => void;
  passed: boolean;
  feedback?: string;
  savedAnswer?: unknown;
}) {
  const [value, setValue] = useState<unknown>(
      savedAnswer ??
        (ex.type === "order"
          ? ex.items
          : ex.type === "match"
            ? ex.pairs.map(() => "")
            : ex.type === "number"
              ? ""
              : []),
    ),
    [attempt, setAttempt] = useState(false);
  return (
    <div className="exercise card">
      <Tag tone="purple">ПРОВЕРКА ПО ПОНЯТНОМУ ПРАВИЛУ</Tag>
      <h3>{ex.question}</h3>
      {(ex.type === "single" || ex.type === "multi") && (
        <div className="options">
          {ex.options.map((text, i) => (
            <label key={text}>
              <input
                type={ex.type === "single" ? "radio" : "checkbox"}
                name="exercise"
                checked={(value as number[]).includes(i)}
                onChange={() => {
                  setValue(
                    ex.type === "single"
                      ? [i]
                      : (value as number[]).includes(i)
                        ? (value as number[]).filter((n) => n !== i)
                        : [...(value as number[]), i],
                  );
                  setAttempt(false);
                }}
              />
              <span>{text}</span>
            </label>
          ))}
        </div>
      )}
      {ex.type === "number" && (
        <label className="field">
          Твой расчёт
          <input
            inputMode="decimal"
            placeholder="Введите число"
            value={value as string}
            onChange={(e) => {
              setValue(e.target.value);
              setAttempt(false);
            }}
          />
        </label>
      )}
      {ex.type === "order" && (
        <ol className="order-list">
          {(value as string[]).map((v, i) => (
            <li key={v}>
              <span>
                {i + 1}. {v}
              </span>
              <button
                className="icon-button"
                aria-label={"Поднять: " + v}
                disabled={i === 0}
                onClick={() => {
                  const arr = [...(value as string[])];
                  [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]];
                  setValue(arr);
                  setAttempt(false);
                }}
              >
                <ArrowUp size={16} />
              </button>
              <button
                className="icon-button"
                aria-label={"Опустить: " + v}
                disabled={i === (value as string[]).length - 1}
                onClick={() => {
                  const arr = [...(value as string[])];
                  [arr[i + 1], arr[i]] = [arr[i], arr[i + 1]];
                  setValue(arr);
                  setAttempt(false);
                }}
              >
                <ArrowDown size={16} />
              </button>
            </li>
          ))}
        </ol>
      )}
      {ex.type === "match" && (
        <div className="match-list">
          {ex.pairs.map(([a], i) => (
            <label key={a}>
              {a}
              <select
                value={(value as string[])[i]}
                onChange={(e) => {
                  const v = [...(value as string[])];
                  v[i] = e.target.value;
                  setValue(v);
                  setAttempt(false);
                }}
              >
                <option value="">Выберите соответствие</option>
                {[...ex.pairs].reverse().map((p) => (
                  <option key={p[1]}>{p[1]}</option>
                ))}
              </select>
            </label>
          ))}
        </div>
      )}
      <button
        className="primary"
        onClick={() => {
          const p = checkExercise(ex, value);
          setAttempt(true);
          onResult(
            p,
            (p ? "Верно. " : "Пока не совпало. ") + ex.explanation,
            value,
          );
        }}
      >
        Проверить ответ
        <Check size={16} />
      </button>
      {(attempt || passed || feedback) && (
        <div className={"feedback " + (passed ? "success" : "")} role="status">
          <strong>{passed ? "Хорошая работа" : "Разберём решение"}</strong>
          <p>{feedback ?? ex.explanation}</p>
          {attempt && !passed && (
            <p>Измени ответ и попробуй снова. Ошибка — часть обучения.</p>
          )}
        </div>
      )}
    </div>
  );
}
function LessonView({
  lesson: l,
  state,
  work: w,
  patch,
  update,
  start,
  notify,
}: {
  lesson: Lesson;
  state: State;
  work: Work;
  patch: (id: number, p: Partial<Work>) => void;
  update: Dispatch<SetStateAction<State>>;
  start: (id: number) => void;
  notify: (s: string) => void;
}) {
  const [simple, setSimple] = useState(false),
    [showExamples, setShowExamples] = useState(false);
  const lastSection = useRef(w.section);
  useEffect(() => {
    if (!l || state.bite) return;
    const saved = w.section;
    if (saved > 0) document.getElementById("part-" + saved)?.scrollIntoView();
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries.find((e) => e.isIntersecting);
        if (entry) {
          const n = Number(entry.target.id.slice(5));
          if (n !== lastSection.current) {
            lastSection.current = n;
            patch(l.id, { section: n });
          }
        }
      },
      { rootMargin: "-15% 0px -70% 0px", threshold: 0 },
    );
    document
      .querySelectorAll(".reading-section")
      .forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [l?.id, state.bite]);
  if (!l)
    return (
      <Empty
        title="Урок не найден"
        text="Выберите один из 60 уроков в программе."
      />
    );
  const sections = [
    "Разобраться в теме",
    "Разобрать примеры",
    "Проверить понимание",
    "Сделать самостоятельно",
    "Закрепить материал",
    "Заметки и закладки",
  ];
  const active = Math.min(5, Math.max(0, w.section));
  const jump = (n: number) => {
    patch(l.id, { section: n });
    setTimeout(
      () =>
        document
          .getElementById("part-" + n)
          ?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "start" }),
      40,
    );
  };
  const visible = (i: number) => !state.bite || active === i;
  return (
    <>
      <div className="lesson-top">
        <button className="text-link" onClick={() => go("course")}>
          <ArrowLeft size={16} />К программе
        </button>
        <span>
          Модуль {l.module} · {modules[l.module - 1].title}
        </span>
        <button
          className={"icon-button " + (w.bookmark ? "selected" : "")}
          aria-label={w.bookmark ? "Убрать закладку" : "Добавить закладку"}
          onClick={() => patch(l.id, { bookmark: !w.bookmark })}
        >
          <Bookmark size={19} fill={w.bookmark ? "currentColor" : "none"} />
        </button>
      </div>
      <div className="lesson-layout">
        <article>
          <div className="lesson-heading">
            <Tag>УРОК {String(l.id).padStart(2, "0")} ИЗ 60</Tag>
            <h1>{l.title}</h1>
            <p>{l.goal}</p>
            <div className="meta">
              <span>
                <Clock size={16} />
                ~120 минут с практикой
              </span>
              <span>
                <FileText size={16} />
                Одна работа в твою копилку
              </span>
            </div>
          </div>
          <div className="lesson-goal">
            <Target size={22} />
            <div>
              <strong>После урока ты сможешь</strong>
              <p>{l.goal}</p>
            </div>
          </div>
          <div className="learning-tools">
            <button className="secondary" onClick={() => setSimple(!simple)}>
              <Sparkles size={15} />
              Объяснить проще
            </button>
            <button
              className="secondary"
              onClick={() => {
                setShowExamples(!showExamples);
                jump(1);
              }}
            >
              Показать пример
            </button>
            <button
              className="secondary"
              onClick={() => {
                jump(0);
                notify("Открыто начало темы. Результаты и черновик сохранены.");
              }}
            >
              Повторить тему
            </button>
          </div>
          {simple && (
            <div className="simple-explain">
              <Tag tone="teal">ПОДГОТОВЛЕННОЕ ОБЪЯСНЕНИЕ</Tag>
              <p>{l.simple}</p>
              <small>
                Это заранее написанная подсказка. Подключения к ИИ нет.
              </small>
            </div>
          )}
          {visible(0) && (
            <section id="part-0" className="reading-section">
              <span className="overline">01 / РАЗОБРАТЬСЯ</span>
              <h2>Самое важное по теме</h2>
              {l.theory.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
              <div className="flow-diagram">
                Задача
                <ArrowRight size={16} />
                Решение
                <ArrowRight size={16} />
                Проверка
                <ArrowRight size={16} />
                Вывод
              </div>
              <div className="reading-note">
                <Clock size={18} />
                <p>
                  План на 2 часа: 25 минут на объяснение, 15 на примеры, 15 на
                  упражнение, 50 на работу и 15 на проверку. Можно разделить на
                  несколько подходов.
                </p>
              </div>
            </section>
          )}
          {visible(1) && (
            <section id="part-1" className="reading-section">
              <span className="overline">02 / УВИДЕТЬ В РАБОТЕ</span>
              <h2>На примере ресторана</h2>
              {l.examples.map((p, i) => (
                <div className="example-card" key={i}>
                  <span>ПРИМЕР {i + 1}</span>
                  <p>{p}</p>
                </div>
              ))}
              {showExamples && (
                <div className="example-card alternate">
                  <span>ЕЩЁ ОДИН РАЗБОР</span>
                  <p>{l.model}</p>
                  <small>
                    Образец показывает подход. Твоя работа может отличаться при
                    соблюдении критериев.
                  </small>
                </div>
              )}
              <div className="case-question">
                <MessageCircle size={19} />
                <p>
                  Представь, что руководитель спрашивает: «Почему ты выбрала
                  именно это решение?» Объясни связь с задачей гостя, назови
                  источник фактов и одно ограничение. Сначала ответь вслух,
                  затем запиши вывод в заметках.
                </p>
              </div>
            </section>
          )}
          {visible(2) && (
            <section id="part-2" className="reading-section">
              <span className="overline">03 / ПОПРОБОВАТЬ</span>
              <h2>Проверь понимание</h2>
              <ExerciseView
                key={l.id}
                ex={l.exercise}
                passed={w.quizPassed}
                feedback={w.quizFeedback}
                savedAnswer={w.answer}
                onResult={(p, f, v) =>
                  patch(l.id, {
                    quizPassed: p,
                    quizFeedback: f,
                    answer: v as Work["answer"],
                    complete: p ? w.complete : false,
                  })
                }
              />
            </section>
          )}
          {visible(3) && (
            <section id="part-3" className="reading-section">
              <span className="overline">04 / СДЕЛАТЬ САМОСТОЯТЕЛЬНО</span>
              <h2>{l.task}</h2>
              <ol className="practice-steps">
                {l.steps.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ol>
              <label className="field">
                Твоя работа
                <textarea
                  rows={10}
                  value={w.draft}
                  placeholder="Начни с черновика. Он сохраняется автоматически в этом браузере."
                  onChange={(e) =>
                    patch(l.id, {
                      draft: e.target.value,
                      complete: false,
                      rubric: l.rubric.map(() => false),
                    })
                  }
                />
              </label>
              <div className="row-between">
                <small className="muted">
                  {w.draft.length} знаков · автосохранение
                </small>
                <button
                  className="text-link"
                  disabled={!w.draft.trim()}
                  onClick={() =>
                    download(
                      "Урок-" + l.id + ".txt",
                      l.title + "\n\n" + w.draft,
                      "text/plain;charset=utf-8",
                    )
                  }
                >
                  <Download size={15} />
                  Скачать работу
                </button>
              </div>
              <details className="model-answer">
                <summary>Посмотреть образец и сравнить</summary>
                <p>{l.model}</p>
                <small>
                  Образец — один возможный подход. Здесь нет автоматической
                  смысловой оценки текста.
                </small>
              </details>
              <details className="model-answer">
                <summary>Использовать ИИ как чернового помощника</summary>
                <p>
                  Если используешь внешний инструмент, передай только
                  вымышленные данные. Запрос: «Помоги составить план работы:{" "}
                  {l.task} Не придумывай факты, цены и результаты. Отдельно
                  перечисли вопросы для проверки».
                </p>
                <p>
                  Сначала запиши свой вариант. После ответа сверь факты с
                  брифом, отредактируй текст и объясни, что изменила. Не
                  передавай пароли, данные гостей и внутренние документы.
                  Academy не подключается к ИИ.
                </p>
              </details>
              <h3>Честная самооценка</h3>
              <p className="muted">
                Сравни работу с образцом. Отмечай критерии, только если можешь
                показать их в своём ответе.
              </p>
              <div className="rubric">
                {l.rubric.map((r, i) => (
                  <label key={i}>
                    <input
                      type="checkbox"
                      checked={w.rubric[i] ?? false}
                      onChange={(e) => {
                        const arr = l.rubric.map((_, j) =>
                          j === i ? e.target.checked : (w.rubric[j] ?? false),
                        );
                        patch(l.id, {
                          rubric: arr,
                          complete: arr.every(Boolean) ? w.complete : false,
                        });
                      }}
                    />
                    {r}
                  </label>
                ))}
              </div>
              <button
                disabled={!w.draft.trim()}
                className="secondary"
                onClick={() => {
                  const id = "lesson-" + l.id;
                  const piece: PortfolioPiece = {
                    id,
                    title: l.title,
                    body: w.draft,
                    kind: "training",
                    permission: false,
                    files: [],
                  };
                  update((s) => ({
                    ...s,
                    pieces: s.pieces.some((p) => p.id === id)
                      ? s.pieces.map((p) =>
                          p.id === id ? { ...p, body: w.draft } : p,
                        )
                      : [...s.pieces, piece],
                  }));
                  notify("Работа добавлена в портфолио как учебная.");
                }}
              >
                <Plus size={16} />
                Добавить работу в портфолио
              </button>
            </section>
          )}
          {visible(4) && (
            <section id="part-4" className="reading-section">
              <span className="overline">05 / ЗАКРЕПИТЬ</span>
              <h2>На что обратить внимание</h2>
              <div className="mistakes">
                {l.mistakes.map((s, i) => (
                  <p key={i}>
                    <span>{i + 1}</span>
                    {s}
                  </p>
                ))}
              </div>
              <div className="memo">
                <Leaf size={24} />
                <div>
                  <strong>Забери с собой</strong>
                  <p>{l.memo}</p>
                </div>
              </div>
              <h3>Повторение за две минуты</h3>
              <p>
                Закрой теорию и объясни тему простыми словами. Приведи свой
                пример и назови ошибку, которую теперь сможешь заметить. Если не
                получается — вернись к объяснению, это нормально.
              </p>
            </section>
          )}
          {visible(5) && (
            <section id="part-5" className="reading-section">
              <span className="overline">06 / ЛИЧНАЯ ТЕТРАДЬ</span>
              <h2>Что хочется запомнить?</h2>
              <label className="field">
                Личные заметки
                <textarea
                  rows={7}
                  value={w.note}
                  placeholder="Новая мысль, вопрос к себе, идея для проекта…"
                  onChange={(e) => patch(l.id, { note: e.target.value })}
                />
              </label>
              <button
                className="secondary"
                onClick={() => patch(l.id, { bookmark: !w.bookmark })}
              >
                <Bookmark size={16} />
                {w.bookmark
                  ? "Убрать из закладок"
                  : "Сохранить урок в закладки"}
              </button>
            </section>
          )}
          {state.bite && (
            <div className="bite-navigation">
              <button
                className="secondary"
                disabled={active === 0}
                onClick={() => jump(active - 1)}
              >
                <ArrowLeft size={16} />
                Назад
              </button>
              <span>Часть {active + 1} из 6</span>
              <button
                className="primary"
                disabled={active === 5}
                onClick={() => jump(active + 1)}
              >
                Дальше
                <ArrowRight size={16} />
              </button>
            </div>
          )}
          <div className="finish-card card">
            <h3>
              {w.complete
                ? "Урок завершён. Хороший шаг вперёд!"
                : "Готова завершить урок?"}
            </h3>
            <p>
              {w.complete
                ? "Вернуться к материалам можно в любое время."
                : "Нужны правильный ответ в упражнении, сохранённая работа и самооценка по всем критериям."}
            </p>
            <button
              className="primary"
              disabled={!w.complete && !canComplete(w, l.rubric.length)}
              onClick={() => {
                if (w.complete) {
                  if (l.id < 60) start(l.id + 1);
                  else go("portfolio");
                } else {
                  patch(l.id, {
                    complete: true,
                    completedAt: new Date().toISOString(),
                  });
                  notify("Урок завершён. Прогресс сохранён.");
                }
              }}
            >
              {w.complete
                ? l.id < 60
                  ? "К следующему уроку"
                  : "К портфолио"
                : "Завершить урок"}
              <CheckCircle2 size={17} />
            </button>
          </div>
        </article>
        <aside className="lesson-aside">
          <div className="card sticky">
            <span className="overline">В ЭТОМ УРОКЕ</span>
            <nav aria-label="Содержание урока">
              {sections.map((s, i) => (
                <button
                  className={active === i ? "active" : ""}
                  key={s}
                  onClick={() => jump(i)}
                >
                  <span>{String(i + 1).padStart(2, "0")}</span>
                  {s}
                </button>
              ))}
            </nav>
            <label className="bite-toggle">
              <input
                type="checkbox"
                checked={state.bite}
                onChange={(e) =>
                  update((s) => ({ ...s, bite: e.target.checked }))
                }
              />
              <div>
                <strong>Небольшими порциями</strong>
                <small>Одна часть за раз</small>
              </div>
            </label>
            <div className="completion-check">
              <span className={w.quizPassed ? "ok" : ""}>
                <CheckCircle2 size={16} />
                Проверка понимания
              </span>
              <span className={w.draft.trim() ? "ok" : ""}>
                <CheckCircle2 size={16} />
                Самостоятельная работа
              </span>
              <span
                className={
                  w.rubric.length === l.rubric.length && w.rubric.every(Boolean)
                    ? "ok"
                    : ""
                }
              >
                <CheckCircle2 size={16} />
                Самооценка
              </span>
            </div>
            <a href="#/reference" className="text-link">
              Незнакомый термин?
              <ArrowRight size={14} />
            </a>
          </div>
        </aside>
      </div>
    </>
  );
}
function Practice({
  state,
  start,
}: {
  state: State;
  start: (id: number) => void;
}) {
  const [filter, setFilter] = useState("all");
  const list = lessons.filter(
    (l) =>
      filter === "all" ||
      (filter === "draft" &&
        state.works[l.id]?.draft &&
        !state.works[l.id]?.complete) ||
      (filter === "done" && state.works[l.id]?.complete) ||
      (filter === "bookmarks" && state.works[l.id]?.bookmark),
  );
  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">ЗНАНИЯ СТАНОВЯТСЯ НАВЫКАМИ</span>
          <h1>Больше пробовать</h1>
          <p>
            60 практических работ: от первых ответов гостям до полноценной
            стратегии.
          </p>
        </div>
      </div>
      <div className="filter-tabs">
        {[
          ["all", "Все задания"],
          ["draft", "Черновики"],
          ["done", "Завершённые"],
          ["bookmarks", "Закладки"],
        ].map(([v, t]) => (
          <button
            key={v}
            aria-pressed={filter === v}
            className={filter === v ? "active" : ""}
            onClick={() => setFilter(v)}
          >
            {t}
          </button>
        ))}
      </div>
      <div className="practice-grid">
        {list.map((l) => (
          <button
            className="card assignment"
            key={l.id}
            onClick={() => start(l.id)}
          >
            <div className="row-between">
              <Tag tone={modules[l.module - 1].color}>МОДУЛЬ {l.module}</Tag>
              {state.works[l.id]?.complete ? (
                <CheckCircle2 className="ok" size={20} />
              ) : (
                <ArrowRight size={18} />
              )}
            </div>
            <h2>{l.task}</h2>
            <p>{l.title}</p>
            <small>
              {state.works[l.id]?.complete
                ? "Завершено с самооценкой"
                : state.works[l.id]?.draft
                  ? "Есть сохранённый черновик"
                  : "Работа по критериям + образец"}
            </small>
          </button>
        ))}
      </div>
      {list.length === 0 && (
        <Empty
          title="Пока здесь чистый лист"
          text="Открой урок и начни практику. Черновик и результат появятся здесь."
          action={
            <a href="#/course" className="primary">
              Выбрать урок
            </a>
          }
        />
      )}
    </>
  );
}
function Simulator({
  state,
  update,
}: {
  state: State;
  update: Dispatch<SetStateAction<State>>;
}) {
  const [tab, setTab] = useState("messages"),
    [selected, setSelected] = useState("move");
  const s = scenarios.find((x) => x.id === selected)!,
    chosen = state.sim[s.id],
    result = chosen === undefined ? null : s.choices[chosen];
  const answered = scenarios.filter((x) => state.sim[x.id] !== undefined);
  const quality = Math.max(
    0,
    Math.min(
      100,
      50 + answered.reduce((a, x) => a + x.choices[state.sim[x.id]].quality, 0),
    ),
  );
  const trust = Math.max(
    0,
    Math.min(
      100,
      50 + answered.reduce((a, x) => a + x.choices[state.sim[x.id]].trust, 0),
    ),
  );
  const statuses = ["Входящие", "В работе", "На согласовании", "Готово"];
  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">ОШИБАТЬСЯ ЗДЕСЬ БЕЗОПАСНО</span>
          <h1>Твой рабочий стол</h1>
          <p>
            Виртуальная команда, реальные по смыслу задачи. Все показатели
            смоделированы.
          </p>
        </div>
        <Tag tone="teal">Учебная симуляция</Tag>
      </div>
      <div className="sim-metrics">
        <div className="card">
          <span>Качество работы</span>
          <strong>
            {quality}
            <small>/100</small>
          </strong>
          <Progress value={quality} />
        </div>
        <div className="card">
          <span>Доверие заказчика</span>
          <strong>
            {trust}
            <small>/100</small>
          </strong>
          <Progress value={trust} />
        </div>
        <div className="card">
          <span>Разобрано ситуаций</span>
          <strong>
            {answered.length}
            <small>/6</small>
          </strong>
          <p>Начальные оценки — 50/100</p>
        </div>
      </div>
      <div className="filter-tabs">
        {[
          ["messages", "Переписка"],
          ["board", "Доска задач"],
          ["calendar", "Календарь и контент-план"],
        ].map(([v, t]) => (
          <button
            key={v}
            aria-pressed={tab === v}
            className={tab === v ? "active" : ""}
            onClick={() => setTab(v)}
          >
            {t}
          </button>
        ))}
      </div>
      {tab === "messages" ? (
        <div className="inbox card">
          <div className="message-list">
            {scenarios.map((x) => (
              <button
                className={x.id === s.id ? "active" : ""}
                key={x.id}
                onClick={() => setSelected(x.id)}
              >
                <span
                  className={
                    "message-avatar " + (x.id === "review" ? "orange" : "blue")
                  }
                >
                  {x.from[0]}
                </span>
                <div>
                  <strong>
                    {x.from}
                    <small>{x.project}</small>
                  </strong>
                  <h2>{x.subject}</h2>
                  <p>
                    {x.role} ·{" "}
                    {state.sim[x.id] !== undefined
                      ? "Решение принято"
                      : "Новая ситуация"}
                  </p>
                </div>
                {state.sim[x.id] !== undefined && <Check size={15} />}
              </button>
            ))}
          </div>
          <div className="conversation">
            <div className="conversation-head">
              <div>
                <h2>{s.subject}</h2>
                <p>
                  {s.from} · {s.role} · {s.project}
                </p>
              </div>
              <Tag tone="orange">
                <Clock size={14} />
                {s.time} мин. по сценарию
              </Tag>
            </div>
            <div className="bubble">
              <p>{s.message}</p>
              <small>{s.from} · учебное сообщение</small>
            </div>
            <div className="sim-time-note">
              <Clock size={14} />
              Время условное: решение расходует указанное число минут. Реального
              обратного отсчёта нет.
            </div>
            <h3>Как поступишь?</h3>
            <div className="decision-options">
              {s.choices.map((c, i) => (
                <button
                  key={i}
                  className={chosen === i ? "chosen" : ""}
                  disabled={result !== null}
                  onClick={() =>
                    update((st) => ({ ...st, sim: { ...st.sim, [s.id]: i } }))
                  }
                >
                  <span>{String.fromCharCode(1040 + i)}</span>
                  <div>
                    {c.text}
                    <small>Займёт {c.minutes} мин.</small>
                  </div>
                  {chosen === i && <CheckCircle2 size={18} />}
                </button>
              ))}
            </div>
            {result && (
              <div
                className={"feedback " + (result.quality > 0 ? "success" : "")}
              >
                <strong>Последствия решения</strong>
                <p>{result.result}</p>
                <div className="consequence">
                  <span>
                    Качество {result.quality > 0 ? "+" : ""}
                    {result.quality}
                  </span>
                  <span>
                    Доверие {result.trust > 0 ? "+" : ""}
                    {result.trust}
                  </span>
                  <span>
                    {result.minutes <= s.time
                      ? "Осталось " + (s.time - result.minutes) + " мин."
                      : "Срок превышен на " +
                        (result.minutes - s.time) +
                        " мин."}
                  </span>
                </div>
                <details>
                  <summary>Разобрать другие варианты</summary>
                  {s.choices.map((c, i) => (
                    <p key={i}>
                      <strong>{c.text}.</strong> {c.result}
                    </p>
                  ))}
                </details>
                <button
                  className="text-link"
                  onClick={() =>
                    update((st) => {
                      const sim = { ...st.sim };
                      delete sim[s.id];
                      return { ...st, sim };
                    })
                  }
                >
                  Переиграть ситуацию
                </button>
              </div>
            )}
          </div>
        </div>
      ) : tab === "board" ? (
        <div className="kanban">
          {statuses.map((status) => (
            <section key={status}>
              <h3>
                {status}
                <span>
                  {
                    tasks.filter(
                      (t) => (state.tasks[t.id] ?? "Входящие") === status,
                    ).length
                  }
                </span>
              </h3>
              {tasks
                .filter((t) => (state.tasks[t.id] ?? "Входящие") === status)
                .map((t) => (
                  <div className="card task-card" key={t.id}>
                    <Tag tone="purple">ЛАНЧGO · УЧЕБНАЯ КАМПАНИЯ</Tag>
                    <h4>{t.title}</h4>
                    <p>{t.owner}</p>
                    <small>
                      <Clock size={13} />
                      {t.due}
                    </small>
                    <label className="field">
                      Статус
                      <select
                        value={state.tasks[t.id] ?? "Входящие"}
                        onChange={(e) =>
                          update((st) => ({
                            ...st,
                            tasks: { ...st.tasks, [t.id]: e.target.value },
                          }))
                        }
                      >
                        {statuses.map((v) => (
                          <option key={v}>{v}</option>
                        ))}
                      </select>
                    </label>
                  </div>
                ))}
            </section>
          ))}
        </div>
      ) : (
        <ContentPlan state={state} update={update} />
      )}
    </>
  );
}
function ContentPlan({
  state,
  update,
}: {
  state: State;
  update: Dispatch<SetStateAction<State>>;
}) {
  const [month, setMonth] = useState(() =>
    new Date().toISOString().slice(0, 7),
  );
  const change = (id: string, key: string, val: string) =>
    update((s) => ({
      ...s,
      plan: s.plan.map((r) => (r.id === id ? { ...r, [key]: val } : r)),
    }));
  const [year, mon] = month.split("-").map(Number);
  const length = new Date(year, mon, 0).getDate(),
    offset = (new Date(year, mon - 1, 1).getDay() + 6) % 7;
  return (
    <>
      <div className="card calendar-card">
        <SectionTitle
          title="Редакционный календарь"
          sub="Учебный план. Публикации в настоящие соцсети не отправляются."
          action={
            <input
              aria-label="Месяц календаря"
              type="month"
              value={month}
              onChange={(e) => e.target.value && setMonth(e.target.value)}
            />
          }
        />
        <div className="calendar-grid">
          {["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"].map((d) => (
            <strong className="weekday" key={d}>
              {d}
            </strong>
          ))}
          {Array.from({ length: offset }, (_, i) => (
            <div className="calendar-day blank" key={"b" + i} />
          ))}
          {Array.from({ length }, (_, i) => {
            const date = month + "-" + String(i + 1).padStart(2, "0");
            return (
              <div className="calendar-day" key={date}>
                <span>{i + 1}</span>
                {state.plan
                  .filter((r) => r.date === date)
                  .map((r) => (
                    <div
                      className={
                        "calendar-post " +
                        (r.status === "Готово" ? "teal" : "blue")
                      }
                      key={r.id}
                      title={r.theme}
                    >
                      {r.platform} · {r.theme || "Без темы"}
                    </div>
                  ))}
              </div>
            );
          })}
        </div>
      </div>
      <div className="card plan-card">
        <SectionTitle
          title="Контент-план"
          sub="Заполняй темы, цели, ответственных и статусы. Всё сохраняется."
          action={
            <button
              className="primary"
              onClick={() =>
                update((s) => ({
                  ...s,
                  plan: [
                    ...s.plan,
                    {
                      id: crypto.randomUUID(),
                      date: month + "-01",
                      platform: "VK",
                      theme: "",
                      format: "Карточки",
                      goal: "",
                      owner: "Я",
                      status: "Идея",
                    },
                  ],
                }))
              }
            >
              <Plus size={16} />
              Добавить
            </button>
          }
        />
        {state.plan.length === 0 ? (
          <Empty
            title="Первый пост начинается с идеи"
            text="Добавь строку. Свяжи тему с задачей гостя и запланируй дату."
          />
        ) : (
          <div className="table-scroll" role="region" aria-label="Редактор плана" tabIndex={0}>
            <table className="plan-table">
              <thead>
                <tr>
                  {[
                    "Дата",
                    "Площадка",
                    "Тема",
                    "Формат",
                    "Цель",
                    "Ответственный",
                    "Статус",
                    "",
                  ].map((x, i) => (
                    <th key={i}>{x}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {state.plan.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <input
                        aria-label="Дата публикации"
                        type="date"
                        value={r.date}
                        onChange={(e) => change(r.id, "date", e.target.value)}
                      />
                    </td>
                    <td>
                      <select
                        aria-label="Площадка"
                        value={r.platform}
                        onChange={(e) =>
                          change(r.id, "platform", e.target.value)
                        }
                      >
                        <option>VK</option>
                        <option>Telegram</option>
                        <option>Другая</option>
                      </select>
                    </td>
                    <td>
                      <input
                        aria-label="Тема публикации"
                        value={r.theme}
                        onChange={(e) => change(r.id, "theme", e.target.value)}
                      />
                    </td>
                    <td>
                      <select
                        aria-label="Формат"
                        value={r.format}
                        onChange={(e) => change(r.id, "format", e.target.value)}
                      >
                        {["Карточки", "Видео", "Текст", "Фото"].map((x) => (
                          <option key={x}>{x}</option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <input
                        aria-label="Цель публикации"
                        value={r.goal}
                        onChange={(e) => change(r.id, "goal", e.target.value)}
                      />
                    </td>
                    <td>
                      <input
                        aria-label="Ответственный"
                        value={r.owner}
                        onChange={(e) => change(r.id, "owner", e.target.value)}
                      />
                    </td>
                    <td>
                      <select
                        aria-label="Статус публикации"
                        value={r.status}
                        onChange={(e) => change(r.id, "status", e.target.value)}
                      >
                        {["Идея", "В работе", "На согласовании", "Готово"].map(
                          (x) => (
                            <option key={x}>{x}</option>
                          ),
                        )}
                      </select>
                    </td>
                    <td>
                      <button
                        className="icon-button"
                        aria-label="Удалить строку"
                        onClick={() => {
                          if (confirm("Удалить строку контент-плана?"))
                            update((s) => ({
                              ...s,
                              plan: s.plan.filter((p) => p.id !== r.id),
                            }));
                        }}
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="button-row">
          <button
            className="secondary"
            disabled={!state.plan.length}
            onClick={() =>
              download(
                "Контент-план.csv",
                toCSV([
                  [
                    "Дата",
                    "Площадка",
                    "Тема",
                    "Формат",
                    "Цель",
                    "Ответственный",
                    "Статус",
                  ],
                  ...state.plan.map((r) => [
                    r.date,
                    r.platform,
                    r.theme,
                    r.format,
                    r.goal,
                    r.owner,
                    r.status,
                  ]),
                ]),
                "text/csv;charset=utf-8",
              )
            }
          >
            <Download size={15} />
            Экспорт CSV
          </button>
          <button
            className="secondary"
            disabled={!state.plan.length}
            onClick={() => {
              const body = state.plan
                .map(
                  (r) =>
                    `${r.date} · ${r.platform} · ${r.theme}\nЦель: ${r.goal}; ${r.format}; ${r.owner}; ${r.status}`,
                )
                .join("\n\n");
              update((s) => ({
                ...s,
                pieces: [
                  ...s.pieces.filter((p) => p.id !== "plan"),
                  {
                    id: "plan",
                    title: "Контент-план на месяц",
                    body,
                    kind: "training",
                    permission: false,
                    files: [],
                  },
                ],
              }));
            }}
          >
            Сохранить в портфолио
          </button>
        </div>
      </div>
    </>
  );
}
function Lab({
  state,
  update,
  notify,
}: {
  state: State;
  update: Dispatch<SetStateAction<State>>;
  notify: (s: string) => void;
}) {
  const [account, setAccount] = useState("Базилик"),
    [format, setFormat] = useState("Все"),
    [metric, setMetric] = useState("reach"),
    [hover, setHover] = useState<number | null>(null),
    [paidOnly, setPaidOnly] = useState(false);
  const data = posts.filter(
      (p) =>
        p.account === account &&
        (format === "Все" || p.format === format) &&
        (!paidOnly || p.cost > 0),
    ),
    sum = summarize(data);
  const metricVal = (p: (typeof posts)[number]) =>
    metric === "reach"
      ? p.reach
      : metric === "ctr"
        ? rate(p.clicks, p.impressions)
        : rate(engagements(p), p.reach);
  const max = Math.max(1, ...data.map(metricVal));
  const labEx: Exercise = {
    type: "number",
    question:
      "В тренировочном посте 80 лайков, 10 комментариев, 5 репостов и 5 сохранений. Охват 2 000. Какой ER по охвату, %?",
    answer: 5,
    tolerance: 0.01,
    explanation:
      "(80 + 10 + 5 + 5) / 2 000 × 100 = 5%. Основание — охват, в числителе четыре вида действий.",
  };
  const labPractice = state.labExercise ?? { answer: "", passed: false };
  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">ПОНИМАТЬ ЧИСЛА, ПРИНИМАТЬ РЕШЕНИЯ</span>
          <h1>Аналитическая лаборатория</h1>
          <p>
            Исследуй три вымышленных аккаунта. Все данные синтетические, за
            октябрь 2026.
          </p>
        </div>
        <Tag tone="purple">Тренировочный набор</Tag>
      </div>
      <div className="lab-filters">
        <label>
          Аккаунт
          <select value={account} onChange={(e) => setAccount(e.target.value)}>
            {["Базилик", "ЛанчGo", "Тёплый хлеб"].map((a) => (
              <option key={a}>{a}</option>
            ))}
          </select>
        </label>
        <label>
          Формат
          <select value={format} onChange={(e) => setFormat(e.target.value)}>
            {["Все", "Карточки", "Видео", "Текст"].map((a) => (
              <option key={a}>{a}</option>
            ))}
          </select>
        </label>
        <label className="paid-filter">
          <input
            type="checkbox"
            checked={paidOnly}
            onChange={(e) => setPaidOnly(e.target.checked)}
          />
          Только платные размещения
        </label>
        <button
          className="secondary"
          onClick={() =>
            download(
              "Учебная-аналитика.csv",
              toCSV([
                [
                  "Дата",
                  "Аккаунт",
                  "Пост",
                  "Формат",
                  "Охват",
                  "Показы",
                  "Лайки",
                  "Комментарии",
                  "Репосты",
                  "Сохранения",
                  "Клики",
                  "Заказы",
                  "Затраты",
                  "Выручка",
                ],
                ...data.map((p) => [
                  p.date,
                  p.account,
                  p.title,
                  p.format,
                  ...[
                    p.reach,
                    p.impressions,
                    p.likes,
                    p.comments,
                    p.shares,
                    p.saves,
                    p.clicks,
                    p.orders,
                    p.cost,
                    p.revenue,
                  ].map(String),
                ]),
              ]),
              "text/csv;charset=utf-8",
            )
          }
        >
          <Download size={16} />
          Выгрузить данные
        </button>
      </div>
      <div className="lab-stats">
        {[
          ["Сумма охватов постов", fmt(sum.reach), "С повторами между постами"],
          [
            "ER по охватам",
            fmt(sum.er, 2) + "%",
            "Сумма действий / сумма охватов",
          ],
          ["CTR по показам", fmt(sum.ctr, 2) + "%", "Клики / показы × 100%"],
          ["Учтённые заказы", fmt(sum.orders), "Учебная атрибуция"],
        ].map(([a, b, c]) => (
          <div className="card" key={a}>
            <span>{a}</span>
            <strong>{b}</strong>
            <small>{c}</small>
          </div>
        ))}
      </div>
      <div className="card chart-card">
        <SectionTitle
          title="Как сработали публикации"
          sub="Нажми на столбик или выбери его клавишей Tab."
          action={
            <select
              aria-label="Показатель графика"
              value={metric}
              onChange={(e) => setMetric(e.target.value)}
            >
              <option value="reach">Охват</option>
              <option value="er">ER по охвату</option>
              <option value="ctr">CTR по показам</option>
            </select>
          }
        />
        <div
          className="bar-chart"
          role="group"
          aria-label="Интерактивный график публикаций"
        >
          {data.map((p) => (
            <button
              key={p.id}
              className={"bar-column " + (hover === p.id ? "hover" : "")}
              onClick={() => setHover(p.id)}
              onMouseEnter={() => setHover(p.id)}
              onMouseLeave={() => setHover(null)}
              onFocus={() => setHover(p.id)}
              onBlur={() => setHover(null)}
              aria-label={
                p.title +
                ": " +
                fmt(metricVal(p), 2) +
                (metric === "reach" ? "" : "%")
              }
            >
              <span className="bar-value">
                {fmt(metricVal(p), metric === "reach" ? 0 : 2)}
                {metric !== "reach" && "%"}
              </span>
              <span
                className="bar"
                style={{
                  height: Math.max(3, (metricVal(p) / max) * 170) + "px",
                }}
              />
              <span className="bar-date">{p.date.slice(8)} окт.</span>
              <small>{p.format}</small>
            </button>
          ))}
        </div>
        <div className="chart-caption" role="status">
          {data.length ? (data.find((p) => p.id === hover)?.title ?? "Выбери публикацию для сравнения") : "Нет публикаций. Сними фильтр рекламы или выбери другой формат."}
          {data.length > 0 && " · Публикаций " + data.length}
        </div>
      </div>
      <div className="table-scroll card" role="region" aria-label="Показатели публикаций" tabIndex={0}>
        <table className="data-table">
          <thead>
            <tr>
              {[
                "Публикация",
                "Охват",
                "Показы",
                "Действия",
                "ER, %",
                "Клики",
                "CTR, %",
                "Затраты",
                "Заказы",
              ].map((x) => (
                <th key={x}>{x}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((p) => (
              <tr key={p.id}>
                <td>
                  <strong>{p.title}</strong>
                  <small>
                    {p.format} · {p.date}
                  </small>
                </td>
                <td>{fmt(p.reach)}</td>
                <td>{fmt(p.impressions)}</td>
                <td>{engagements(p)}</td>
                <td>{fmt(rate(engagements(p), p.reach), 2)}</td>
                <td>{p.clicks}</td>
                <td>{fmt(rate(p.clicks, p.impressions), 2)}</td>
                <td>{fmt(p.cost)} ₽</td>
                <td>{p.orders}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="lab-grid">
        <div>
          <div className="card formula-card">
            <h3>Формулы без магии</h3>
            <dl>
              <dt>Вовлечения</dt>
              <dd>Лайки + комментарии + репосты + сохранения</dd>
              <dt>ER по охватам выбранных постов</dt>
              <dd>
                {sum.eng} / {sum.reach} × 100 = {fmt(sum.er, 2)}%
              </dd>
              <dt>CTR по показам</dt>
              <dd>
                {sum.clicks} / {sum.impressions} × 100 = {fmt(sum.ctr, 2)}%
              </dd>
              <dt>CPC выбранного набора</dt>
              <dd>
                {sum.cost} ₽ / {sum.clicks} ={" "}
                {sum.cpc === null ? "не определён" : fmt(sum.cpc, 2) + " ₽"}
              </dd>
              <dt>CPM выбранного набора</dt>
              <dd>
                {sum.cost} ₽ / {sum.impressions} × 1 000 ={" "}
                {sum.impressions
                  ? fmt((sum.cost / sum.impressions) * 1000, 2) + " ₽"
                  : "не определён"}
              </dd>
              <dt>Конверсия из клика в учебный заказ</dt>
              <dd>
                {sum.orders} / {sum.clicks} × 100 ={" "}
                {sum.clicks
                  ? fmt((sum.orders / sum.clicks) * 100, 2) + "%"
                  : "не определена"}
              </dd>
              <dt>CPA учебного заказа</dt>
              <dd>
                {sum.cost} ₽ / {sum.orders} ={" "}
                {sum.cpa === null ? "не определён" : fmt(sum.cpa, 2) + " ₽"}
              </dd>
            </dl>
            <p className="muted">
              Если фильтр платных размещений выключен, CPC набора включает
              органические клики. Для оценки рекламы включи фильтр выше. Охваты
              между постами пересекаются. Заказы в наборе связаны с кликами
              условно; реальная работа требует правил атрибуции. Выручка не
              означает прибыль.
            </p>
          </div>
          <ExerciseView
            ex={labEx}
            passed={labPractice.passed}
            feedback={labPractice.feedback}
            savedAnswer={labPractice.answer}
            onResult={(p, f, v) =>
              update((s) => ({
                ...s,
                labExercise: { answer: String(v), passed: p, feedback: f },
              }))
            }
          />
        </div>
        <div className="card lab-report">
          <Tag>ТВОЯ АНАЛИТИЧЕСКАЯ ЗАПИСКА</Tag>
          <h3>Что расскажешь руководителю?</h3>
          <p>
            Выбери цель. Сравни форматы, объясни два наблюдения, назови
            ограничения и предложи три действия. Сохраняй основания и формулы.
          </p>
          <label className="field">
            Учебный отчёт
            <textarea
              rows={14}
              value={state.labReport}
              onChange={(e) =>
                update((s) => ({ ...s, labReport: e.target.value }))
              }
              placeholder="Аккаунт и период…\nЦель…\nДанные и расчёты…\nВыводы…\nОграничения…\nРекомендации…"
            />
          </label>
          <button
            className="primary"
            disabled={!state.labReport.trim()}
            onClick={() => {
              update((s) => ({
                ...s,
                pieces: [
                  ...s.pieces.filter((p) => p.id !== "lab-report"),
                  {
                    id: "lab-report",
                    title: "Отчёт об эффективности",
                    body: s.labReport,
                    kind: "training",
                    permission: false,
                    files: [],
                  },
                ],
              }));
              notify("Учебный отчёт сохранён в портфолио.");
            }}
          >
            В портфолио
            <ArrowRight size={16} />
          </button>
          <details>
            <summary>Критерии и образец подхода</summary>
            <p>
              Проверка: цель указана; показатели имеют основания; форматы
              сравниваются с учётом бюджета; учебные данные подписаны;
              рекомендации связаны с выводами.
            </p>
            <p>
              Пример: видео расширяет охват, но карточки могут давать больше
              кликов. По этой малой синтетической выборке нельзя утверждать
              причинность. Предлагаем тест с одинаковыми условиями и явный учёт
              обращений.
            </p>
          </details>
        </div>
      </div>
    </>
  );
}
function Projects({
  state,
  update,
  start,
}: {
  state: State;
  update: Dispatch<SetStateAction<State>>;
  start: (id: number) => void;
}) {
  const [project, setProject] = useState("basil");
  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">ОТ УЧЕБНОЙ ЗАДАЧИ К ПЕРВОМУ ОПЫТУ</span>
          <h1>Три проекта для роста</h1>
          <p>
            Два вымышленных бизнеса и пошаговый путь к ограниченной реальной
            практике.
          </p>
        </div>
      </div>
      <div className="project-tabs">
        {[
          ["basil", "Базилик", "Ресторан · стратегия и контент", "teal"],
          ["lunch", "ЛанчGo", "Доставка · команда и процессы", "orange"],
          [
            "real",
            "Твой первый клиент",
            "Реальная практика · с согласия",
            "blue",
          ],
        ].map(([id, title, sub, tone]) => (
          <button
            aria-pressed={project === id}
            className={"card " + (project === id ? "active" : "")}
            key={id}
            onClick={() => setProject(id)}
          >
            <span className={"icon-box " + tone}>
              {id === "basil" ? (
                <Leaf size={25} />
              ) : id === "lunch" ? (
                <BriefcaseBusiness size={25} />
              ) : (
                <Target size={25} />
              )}
            </span>
            <h2>{title}</h2>
            <p>{sub}</p>
          </button>
        ))}
      </div>
      {project !== "real" ? (
        <div className="project-detail card">
          <Tag tone={project === "basil" ? "teal" : "orange"}>
            ВЫМЫШЛЕННЫЙ БИЗНЕС · УЧЕБНЫЙ БРИФ
          </Tag>
          <h2>
            {project === "basil"
              ? "Знакомься, «Базилик»"
              : "Знакомься, «ЛанчGo»"}
          </h2>
          <p className="large-copy">
            {project === "basil"
              ? "Небольшой ресторан современной домашней кухни рядом с офисным кварталом. 42 посадочных места, спокойная атмосфера и открытая кухня."
              : "Доставка обедов в офисы в радиусе пяти километров. Небольшая команда, ограниченный бюджет и растущий поток вопросов от клиентов."}
          </p>
          <div className="brief-grid">
            <section>
              <h3>Продукт и условия</h3>
              {project === "basil" ? (
                <>
                  <p>
                    Будни 12–15: суп, паста и напиток — 690 ₽. Основное меню:
                    томатный суп 390 ₽, паста с овощами 590 ₽, курица с
                    картофелем 650 ₽, чизкейк 320 ₽. Часы: 11–22. Учебный адрес:
                    улица Садовая, 12, город N.
                  </p>
                  <p>
                    Бронь подтверждает администратор. Состав, аллергены, наличие
                    и время подачи перед реальной публикацией проверяются
                    отдельно. Все цены — часть вымышленного задания.
                  </p>
                </>
              ) : (
                <>
                  <p>
                    Обед — 590 ₽, набор на двоих — 900 ₽. Доставка 11–16, будни;
                    учебный минимальный заказ — 590 ₽. Условия и зона доставки
                    должны быть явно указаны в материалах.
                  </p>
                  <p>
                    Бюджет учебного месяца 30 000 ₽: производство 8 000 ₽,
                    размещения 18 000 ₽, резерв 4 000 ₽. Нельзя тратить резерв
                    без согласования.
                  </p>
                </>
              )}
            </section>
            <section>
              <h3>Гости и барьеры</h3>
              <p>
                {project === "basil"
                  ? "Офисные сотрудники рядом: перерыв 40–60 минут, хотят заранее понимать цену и состав. Вечером — пары и встречи друзей; в выходные — семьи. Главные барьеры: неясное меню, время подачи и поиск входа. Это учебные гипотезы, не результаты интервью."
                  : "Сотрудники небольших офисов: важны предсказуемое время, температура еды и понятная зона доставки. Барьеры: неясные сроки, страх холодного заказа, нет простого ответа на вопрос. Все сегменты заданы для тренировки."}
              </p>
              <h3>Конкуренты</h3>
              <p>
                {project === "basil"
                  ? "«Печка»: обед 620 ₽, меню видно в закрепе; «Соль»: 750 ₽, удобная бронь; столовая «Перерыв»: 450 ₽, быстро, мало информации о составе. Все бренды вымышлены."
                  : "«Обед рядом»: 550 ₽, короткое меню; «Бокс&Соус»: 650 ₽, заметные наборы; кафе «Перерыв»: самовывоз 450 ₽. Охват и продажи конкурентов неизвестны."}
              </p>
            </section>
            <section>
              <h3>Цель и исходные данные</h3>
              <p>
                {project === "basil"
                  ? "Учебный исходный уровень: 20 обращений по обеду за четыре недели. Гипотеза цели — 26 обращений за следующие четыре недели. Визиты учитываются отдельно администратором. Три публикации в неделю, одна двухчасовая съёмка в месяц."
                  : "Кампания на четыре недели: проверить понятность предложения, координацию команды и работу с обращениями. Учебная аналитика доступна в лаборатории. Цель согласуется с доступным методом учёта, прогнозы не выдаются за факты."}
              </p>
            </section>
            <section>
              <h3>Команда и ограничения</h3>
              <p>
                {project === "basil"
                  ? "Марина — управляющая и финальное согласование; шеф подтверждает состав; Илья — дизайнер; ты — SMM-менеджер. Ответ на согласование — до конца следующего рабочего дня. Никаких неподтверждённых скидок и чужих фото."
                  : "Олег — владелец и бюджет; Илья — дизайнер, 6 часов в неделю; автор — 4 часа; менеджер смены решает вопросы заказов. Ты координируешь сроки, но не обещаешь возврат без полномочий."}
              </p>
            </section>
          </div>
          <h3>Твои результаты</h3>
          <div className="deliverables">
            {(project === "basil"
              ? [
                  "Исследование",
                  "Стратегия",
                  "Месячный план",
                  "Пять публикаций",
                  "ТЗ и сценарий",
                ]
              : [
                  "Доска задач",
                  "Редакционный календарь",
                  "Ответы на жалобы",
                  "План блогеров",
                  "Отчёт",
                ]
            ).map((x) => (
              <Tag tone="neutral" key={x}>
                {x}
              </Tag>
            ))}
          </div>
          <div className="button-row">
            <button
              className="primary"
              onClick={() => (project === "basil" ? start(6) : go("simulator"))}
            >
              {project === "basil"
                ? "Начать исследование"
                : "Открыть рабочий тренажёр"}
              <ArrowRight size={16} />
            </button>
            <button className="secondary" onClick={() => go("portfolio")}>
              Собрать работы
            </button>
          </div>
        </div>
      ) : (
        <div className="project-detail card">
          <Tag>РЕАЛЬНАЯ ПРАКТИКА · ПЛАН, А НЕ ПОДТВЕРЖДЕНИЕ ОПЫТА</Tag>
          <h2>Маленький проект с ясными границами</h2>
          <p>
            Предложи знакомому кафе аудит и три черновика публикаций за две
            недели. Сначала согласуй задачу и разрешения. Можно работать без
            доступа к аккаунту — владелец размещает материалы сам.
          </p>
          <div className="example-card">
            <span>ОБРАЗЕЦ ПЕРВОГО ОБРАЩЕНИЯ</span>
            <p>
              Здравствуйте! Я учусь SMM и хотела бы предложить небольшой пилот:
              проверить навигацию в соцсетях и подготовить три черновика
              публикаций за две недели. Вы проверяете факты и решаете, что
              размещать. Без доступа к клиентским данным и обещаний роста
              продаж. Условия, объём и возможность показать работу в портфолио
              обсудим отдельно. Можно рассказать подробнее?
            </p>
          </div>
          <p className="muted">
            Приложение не отправляет сообщения. Отметки ниже — твой
            организационный список; они не подтверждают факт работы или согласия
            владельца.
          </p>
          <div className="real-checklist">
            {realSteps.map((r, i) => (
              <label key={r}>
                <input
                  type="checkbox"
                  checked={state.real[i] ?? false}
                  onChange={(e) =>
                    update((s) => ({
                      ...s,
                      real: { ...s.real, [i]: e.target.checked },
                    }))
                  }
                />
                <span>
                  <small>ШАГ {i + 1}</small>
                  {r}
                </span>
              </label>
            ))}
          </div>
          <button className="secondary" onClick={() => start(57)}>
            Урок о реальном проекте
            <ArrowRight size={16} />
          </button>
        </div>
      )}
    </>
  );
}
function portfolioHTML(pieces: PortfolioPiece[]) {
  return (
    '<!doctype html><html lang="ru"><meta charset="utf-8"><title>Моё портфолио · SMM Academy</title><style>body{font:16px/1.65 system-ui;max-width:850px;margin:60px auto;padding:0 30px;color:#18253a}h1{font-size:42px}article{break-inside:avoid;border-top:1px solid #ddd;margin:35px 0;padding-top:25px}pre{white-space:pre-wrap;font:inherit}.label{font-size:13px;color:#466aaf}a{color:#2864ed}@media print{body{margin:0}}</style><h1>Моё SMM-портфолио</h1><p>Учебные и реальные работы обозначены отдельно. Сведения о реальных проектах предоставлены автором, приложение их не удостоверяет.</p>' +
    pieces
      .filter((p) => p.body.trim() || p.files.length)
      .map(
        (p) =>
          '<article><p class="label">' +
          (p.kind === "training"
            ? "УЧЕБНЫЙ ПРОЕКТ"
            : "РЕАЛЬНЫЙ ПРОЕКТ · ПО СВЕДЕНИЯМ АВТОРА") +
          (p.kind === "real"
            ? " · Разрешение на раскрытие: " +
              (p.permission
                ? "отмечено автором"
                : "не отмечено, не публиковать")
            : "") +
          "</p><h2>" +
          escapeHTML(p.title) +
          "</h2><pre>" +
          escapeHTML(p.body) +
          "</pre>" +
          p.files
            .map(
              (f) =>
                "<p>Приложение: " +
                escapeHTML(f.name) +
                " (" +
                fmt(f.size / 1024) +
                " КБ). Файл включён в резервную копию Academy.</p>",
            )
            .join("") +
          "</article>",
      )
      .join("") +
    "</html>"
  );
}
function Portfolio({
  state,
  update,
  notify,
}: {
  state: State;
  update: Dispatch<SetStateAction<State>>;
  notify: (s: string) => void;
}) {
  const [selected, setSelected] = useState<string | null>(null),
    [tab, setTab] = useState("works");
  const piece = state.pieces.find((p) => p.id === selected);
  const patch = (id: string, data: Partial<PortfolioPiece>) =>
    update((s) => ({
      ...s,
      pieces: s.pieces.map((p) => (p.id === id ? { ...p, ...data } : p)),
    }));
  const add = (title: string) => {
    const existing = state.pieces.find((p) => p.title === title);
    if (existing) {
      setSelected(existing.id);
      return;
    }
    const id = crypto.randomUUID();
    update((s) => ({
      ...s,
      pieces: [
        ...s.pieces,
        { id, title, body: "", kind: "training", permission: false, files: [] },
      ],
    }));
    setSelected(id);
  };
  async function attach(file: File) {
    if (!piece) return;
    if (file.size > 8 * 1024 * 1024) {
      notify("Файл больше 8 МБ. Выберите уменьшенную версию.");
      return;
    }
    try {
      const data = await new Promise<string>((res, rej) => {
        const r = new FileReader();
        r.onload = () => res(String(r.result));
        r.onerror = rej;
        r.readAsDataURL(file);
      });
      const total = state.pieces
        .flatMap((p) => p.files)
        .reduce((a, f) => a + f.size, 0);
      if (total + file.size > 24 * 1024 * 1024) {
        notify(
          "Лимит вложений — 24 МБ. Удалите лишние после резервного копирования.",
        );
        return;
      }
      update((s) => ({
        ...s,
        pieces: s.pieces.map((p) =>
          p.id === piece.id
            ? {
                ...p,
                files: [
                  ...p.files,
                  {
                    id: crypto.randomUUID(),
                    name: file.name,
                    type: file.type,
                    data,
                    size: file.size,
                    piece: p.id,
                  },
                ],
              }
            : p,
        ),
      }));
      notify("Файл сохранён вместе с портфолио.");
    } catch {
      notify("Файл не удалось прочитать. Попробуйте ещё раз.");
    }
  }
  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">СОБИРАЙ ДОКАЗАТЕЛЬСТВА НАВЫКОВ</span>
          <h1>Моё портфолио</h1>
          <p>
            Из маленьких работ складывается твой первый профессиональный кейс.
          </p>
        </div>
        <div className="button-row no-print">
          <button
            className="secondary"
            disabled={
              !state.pieces.some((p) => p.body.trim() || p.files.length)
            }
            onClick={() =>
              download(
                "SMM-портфолио.html",
                portfolioHTML(state.pieces),
                "text/html;charset=utf-8",
              )
            }
          >
            <Download size={16} />
            Экспорт HTML
          </button>
          <button className="primary" onClick={() => window.print()}>
            <Printer size={16} />
            Печать / PDF
          </button>
        </div>
      </div>
      <div className="filter-tabs no-print">
        <button
          className={tab === "works" ? "active" : ""}
          onClick={() => setTab("works")}
        >
          Мои работы
        </button>
        <button
          className={tab === "skills" ? "active" : ""}
          onClick={() => setTab("skills")}
        >
          Матрица компетенций
        </button>
      </div>
      {tab === "works" ? (
        <div className="portfolio-layout no-print">
          <aside className="card portfolio-list">
            <h2>Основа портфолио</h2>
            {portfolioTitles.map((title, i) => {
              const p = state.pieces.find((p) => p.title === title);
              return (
                <button
                  className={p?.id === selected ? "active" : ""}
                  key={title}
                  onClick={() => add(title)}
                >
                  <span>
                    {p && (p.body.trim() || p.files.length) ? (
                      <CheckCircle2 size={17} />
                    ) : (
                      String(i + 1).padStart(2, "0")
                    )}
                  </span>
                  {title}
                  <ChevronRight size={14} />
                </button>
              );
            })}
            {state.pieces
              .filter((p) => !portfolioTitles.includes(p.title))
              .map((p) => (
                <button
                  key={p.id}
                  className={selected === p.id ? "active" : ""}
                  onClick={() => setSelected(p.id)}
                >
                  <FileText size={16} />
                  {p.title}
                </button>
              ))}
            <button
              className="text-link"
              onClick={() => {
                const id = crypto.randomUUID();
                update((s) => ({
                  ...s,
                  pieces: [
                    ...s.pieces,
                    {
                      id,
                      title: "Новая работа",
                      body: "",
                      kind: "training",
                      permission: false,
                      files: [],
                    },
                  ],
                }));
                setSelected(id);
              }}
            >
              <Plus size={16} />
              Добавить свою работу
            </button>
          </aside>
          <div className="card portfolio-editor">
            {piece ? (
              <>
                <div className="row-between">
                  <Tag tone={piece.kind === "training" ? "purple" : "teal"}>
                    {piece.kind === "training"
                      ? "УЧЕБНАЯ РАБОТА"
                      : "РЕАЛЬНАЯ · ПО СВЕДЕНИЯМ АВТОРА"}
                  </Tag>
                  <button
                    className="icon-button"
                    aria-label="Удалить работу"
                    onClick={() => {
                      if (confirm("Удалить работу и её вложения?")) {
                        update((s) => ({
                          ...s,
                          pieces: s.pieces.filter((p) => p.id !== piece.id),
                        }));
                        setSelected(null);
                      }
                    }}
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
                <label className="field">
                  Название
                  <input
                    value={piece.title}
                    onChange={(e) => patch(piece.id, { title: e.target.value })}
                  />
                </label>
                <label className="field">
                  Тип проекта
                  <select
                    value={piece.kind}
                    onChange={(e) =>
                      patch(piece.id, {
                        kind: e.target.value as PortfolioPiece["kind"],
                        permission: false,
                      })
                    }
                  >
                    <option value="training">Учебный проект</option>
                    <option value="real">
                      Реальный проект (по сведениям автора)
                    </option>
                  </select>
                </label>
                {piece.kind === "real" && (
                  <div className="real-permission">
                    <p>
                      Опиши период, роль, источники и реальные результаты.
                      Приложение не подтверждает опыт и согласия.
                    </p>
                    <label>
                      <input
                        type="checkbox"
                        checked={piece.permission}
                        onChange={(e) =>
                          patch(piece.id, { permission: e.target.checked })
                        }
                      />
                      У меня есть разрешение владельца раскрывать эти материалы.
                      Основание и границы описаны в кейсе.
                    </label>
                    {!piece.permission && (
                      <small>
                        До получения разрешения не публикуй этот кейс.
                      </small>
                    )}
                  </div>
                )}
                <label className="field">
                  Содержание
                  <textarea
                    rows={15}
                    value={piece.body}
                    onChange={(e) => patch(piece.id, { body: e.target.value })}
                    placeholder="Контекст и задача…\nМоя роль…\nИсточники и ограничения…\nЧто сделала и почему…\nМатериалы…\nРезультат и его основания…\nВыводы…"
                  />
                </label>
                <div className="row-between">
                  <small className="muted">
                    Автосохранение · {piece.body.length} знаков
                  </small>
                  <label className="file-button secondary">
                    <Upload size={15} />
                    Прикрепить файл
                    <input
                      type="file"
                      onChange={(e) => {
                        if (e.target.files?.[0]) void attach(e.target.files[0]);
                        e.target.value = "";
                      }}
                    />
                  </label>
                </div>
                <p className="muted small">
                  До 8 МБ на файл, 24 МБ всего. Вложения полностью входят в
                  резервную копию JSON; HTML и печать содержат их перечень.
                </p>
                <div className="attachments">
                  {piece.files.map((f) => (
                    <div key={f.id}>
                      <FileText size={17} />
                      <a href={f.data} download={f.name}>
                        {f.name}
                      </a>
                      <small>{fmt(f.size / 1024)} КБ</small>
                      <button
                        className="icon-button"
                        aria-label={"Удалить файл " + f.name}
                        onClick={() => {
                          if (confirm("Удалить вложение?"))
                            patch(piece.id, {
                              files: piece.files.filter((x) => x.id !== f.id),
                            });
                        }}
                      >
                        <X size={15} />
                      </button>
                    </div>
                  ))}
                </div>
                <button
                  className="secondary"
                  onClick={() =>
                    download(
                      piece.title + ".txt",
                      piece.body,
                      "text/plain;charset=utf-8",
                    )
                  }
                >
                  <Download size={15} />
                  Скачать текст работы
                </button>
              </>
            ) : (
              <Empty
                title="Здесь будет история твоего роста"
                text="Выбери раздел слева. Работы из уроков и лаборатории тоже можно добавить сюда."
              />
            )}
          </div>
        </div>
      ) : (
        <div className="card competency no-print">
          <SectionTitle
            title="Что уже умею, что ещё проверить"
            sub="Основано на задачах вакансии. Завершение урока и отметка автора не заменяют независимую оценку или подтверждённый опыт."
          />
          <div className="table-scroll" role="region" aria-label="Таблица работ" tabIndex={0}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Компетенция</th>
                  <th>Уроки</th>
                  <th>Работа для подтверждения</th>
                  <th>Следующий шаг</th>
                </tr>
              </thead>
              <tbody>
                {modules.map((m) => {
                  const count = lessons.filter(
                    (l) => l.module === m.id && state.works[l.id]?.complete,
                  ).length;
                  const evidence = state.pieces
                    .filter(
                      (p) =>
                        (p.id.startsWith("lesson-") &&
                          lessonById(Number(p.id.slice(7)))?.module === m.id) ||
                        p.title ===
                          (
                            {
                              2: "Анализ конкурентов",
                              3: "SMM-стратегия",
                              4: "Подборка публикаций",
                              5: "ТЗ дизайнеру",
                              6: "Контент-план на месяц",
                              10: "План работы с блогерами",
                              11: "Отчёт об эффективности",
                              12: "Финальный кейс проекта",
                            } as Record<number, string>
                          )[m.id],
                    )
                    .filter((p) => p.body.trim() || p.files.length);
                  return (
                    <tr key={m.id}>
                      <td>
                        <strong>{m.skill}</strong>
                        <small>
                          {m.id === 6
                            ? "Создание контента от идеи до выпуска"
                            : m.id === 8
                              ? "Команда, подрядчики, видео и внешние партнёры"
                              : m.id === 7
                                ? "Кросспостинг и дополнительные площадки"
                                : m.id === 9
                                  ? "Комментарии и репутация"
                                  : m.id === 10
                                    ? "Блогеры, рекламные обращения, коллаборации и розыгрыши"
                                    : m.id === 11
                                      ? "Метрики и ежемесячная отчётность"
                                      : "Основа профессиональной работы"}
                        </small>
                      </td>
                      <td>
                        {count}/5
                        <Progress value={count * 20} />
                      </td>
                      <td>
                        {evidence.length ? (
                          evidence.map((p) => (
                            <div key={p.id}>
                              {p.title}
                              <small>
                                {p.kind === "training"
                                  ? "Учебная"
                                  : "Реальная по отметке автора"}{" "}
                                · {p.files.length} влож.
                              </small>
                            </div>
                          ))
                        ) : (
                          <span className="muted">Работа ещё не добавлена</span>
                        )}
                      </td>
                      <td>
                        {count < 5
                          ? "Изучить и выполнить практику"
                          : !evidence.length
                            ? "Добавить работу"
                            : "Получить внешнюю обратную связь и реальный опыт"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p>
            <a
              href={sourceLinks[0].url}
              target="_blank"
              rel="noreferrer"
              className="text-link"
            >
              Сверить актуальные требования вакансии
              <ExternalLink size={14} />
            </a>
          </p>
        </div>
      )}
      <div className="print-portfolio">
        <h1>Моё SMM-портфолио</h1>
        <p>
          Учебные и реальные работы обозначены отдельно. Сведения предоставлены
          автором; приложение их не удостоверяет.
        </p>
        {state.pieces
          .filter((p) => p.body.trim() || p.files.length)
          .map((p) => (
            <article key={p.id}>
              <small>
                {p.kind === "training"
                  ? "УЧЕБНЫЙ ПРОЕКТ"
                  : "РЕАЛЬНЫЙ ПРОЕКТ · ПО СВЕДЕНИЯМ АВТОРА"}
                {p.kind === "real" && !p.permission
                  ? " · РАЗРЕШЕНИЕ НЕ ОТМЕЧЕНО, НЕ ПУБЛИКОВАТЬ"
                  : ""}
              </small>
              <h2>{p.title}</h2>
              <div className="prewrap">{p.body}</div>
              {p.files.map((f) => (
                <p key={f.id}>
                  Приложение: {f.name}, {fmt(f.size / 1024)} КБ (в резервной
                  копии JSON).
                </p>
              ))}
            </article>
          ))}
      </div>
    </>
  );
}
function Reference({ value }: { value: string }) {
  const [q, setQ] = useState(value),
    [tab, setTab] = useState("terms");
  const list = glossary.filter((g) =>
    g.join(" ").toLowerCase().includes(q.toLowerCase()),
  );
  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">ПОНЯТНОЕ ОБЪЯСНЕНИЕ ПОД РУКОЙ</span>
          <h1>Справочник</h1>
          <p>
            Термины, формулы и рабочие шаблоны. Можно возвращаться в любой
            момент.
          </p>
        </div>
      </div>
      <div className="reference-search">
        <Search size={21} />
        <input
          aria-label="Поиск в справочнике"
          placeholder="Например, ER, бриф или конверсия"
          value={q}
          onChange={(e) => { setTab("terms"); setQ(e.target.value); }}
        />
      </div>
      <div className="filter-tabs">
        {[
          ["terms", "Термины и формулы"],
          ["templates", "Шаблоны и чек-листы"],
          ["sources", "Источники и актуальность"],
        ].map(([v, t]) => (
          <button
            key={v}
            aria-pressed={tab === v}
            className={tab === v ? "active" : ""}
            onClick={() => setTab(v)}
          >
            {t}
          </button>
        ))}
      </div>
      {tab === "terms" ? (
        <div className="glossary-grid">
          {list.map(([a, b]) => (
            <div className="card term" key={a}>
              <span className="tiny-icon">
                <BookOpen size={17} />
              </span>
              <h2>{a}</h2>
              <p>{b}</p>
            </div>
          ))}
          {!list.length && (
            <Empty
              title="Термин не найден"
              text="Попробуйте более короткое слово или откройте шаблоны."
            />
          )}
        </div>
      ) : tab === "templates" ? (
        <div className="template-grid">
          {templates
            .filter((t) => t.join(" ").toLowerCase().includes(q.toLowerCase()))
            .map(([title, body]) => (
              <div className="card" key={title}>
                <span className="icon-box blue">
                  <FileText size={21} />
                </span>
                <h2>{title}</h2>
                <pre>{body}</pre>
                <button
                  className="secondary"
                  onClick={() =>
                    download(title + ".txt", body, "text/plain;charset=utf-8")
                  }
                >
                  <Download size={15} />
                  Скачать шаблон
                </button>
              </div>
            ))}
        </div>
      ) : (
        <div className="sources">
          <div className="reading-note">
            <ShieldCheck size={24} />
            <p>
              Курс даёт базовый рабочий порядок, а не юридическое заключение.
              Перед рекламой и реальным проектом проверяйте действующие правила.
              Часть официальных страниц не была доступна для автоматического
              чтения 08.11.2026; это указано ниже.
            </p>
          </div>
          {sourceLinks
            .filter((s) =>
              (s.title + " " + s.note).toLowerCase().includes(q.toLowerCase()),
            )
            .map((s) => (
              <div className="card" key={s.url}>
                <a
                  className="text-link"
                  href={s.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  {s.title}
                  <ExternalLink size={15} />
                </a>
                <p>{s.note}</p>
              </div>
            ))}
        </div>
      )}
    </>
  );
}
function SettingsView({
  state,
  update,
  notify,
}: {
  state: State;
  update: Dispatch<SetStateAction<State>>;
  notify: (s: string) => void;
}) {
  const [candidate, setCandidate] = useState<State | null>(null),
    [err, setErr] = useState("");
  const backup = () =>
    download(
      "SMM-Academy-копия-" + new Date().toISOString().slice(0, 10) + ".json",
      JSON.stringify({
        app: "smm-academy",
        exportedAt: new Date().toISOString(),
        state,
      }),
    );
  async function load(file: File) {
    setCandidate(null);
    setErr("");
    if (file.size > 64 * 1024 * 1024) {
      setErr("Файл больше 64 МБ. Выберите резервную копию Academy.");
      return;
    }
    try {
      setCandidate(validateBackup(JSON.parse(await file.text())));
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Не удалось прочитать файл.");
    }
  }
  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">ТВОЁ ПРОСТРАНСТВО, ТВОИ НАСТРОЙКИ</span>
          <h1>Учиться с удобством</h1>
          <p>
            Данные остаются в этом браузере. Резервная копия помогает перенести
            их и сохранить отдельно.
          </p>
        </div>
      </div>
      <div className="settings-grid">
        <section className="card">
          <span className="icon-box blue">
            <Download size={22} />
          </span>
          <h2>Резервная копия</h2>
          <p>
            Скачивается весь прогресс: работы, заметки, календарь, тренажёр,
            портфолио и вложенные файлы.
          </p>
          <button className="primary" onClick={backup}>
            <Download size={16} />
            Скачать копию JSON
          </button>
          <hr />
          <h3>Восстановить или перенести</h3>
          <p>
            Импорт полностью заменит текущие данные после проверки и твоего
            подтверждения ниже.
          </p>
          <label className="secondary file-button">
            <Upload size={16} />
            Выбрать резервную копию
            <input
              type="file"
              accept=".json,application/json"
              onChange={(e) => {
                if (e.target.files?.[0]) void load(e.target.files[0]);
                e.target.value = "";
              }}
            />
          </label>
          {err && (
            <div role="alert" className="feedback">
              {err}
            </div>
          )}
          {candidate && (
            <div className="import-preview">
              <h3>Копия проверена</h3>
              <p>
                Завершено уроков:{" "}
                {
                  Object.values(candidate.works).filter((w) => w.complete)
                    .length
                }
                . Работ: {candidate.pieces.length}. Вложений:{" "}
                {candidate.pieces.flatMap((p) => p.files).length}.
              </p>
              <p>
                Сначала сохрани текущую копию, если она нужна. Восстановление
                заменит данные этого браузера.
              </p>
              <div className="button-row">
                <button className="secondary" onClick={backup}>
                  Скачать текущую
                </button>
                <button
                  className="primary"
                  onClick={() => {
                    update(candidate);
                    setCandidate(null);
                    notify("Данные из копии восстановлены.");
                  }}
                >
                  Заменить данными из копии
                </button>
                <button
                  className="text-link"
                  onClick={() => setCandidate(null)}
                >
                  Отмена
                </button>
              </div>
            </div>
          )}
        </section>
        <div className="right-stack">
          <section className="card">
            <h2>Внешний вид</h2>
            <div className="theme-choices">
              <button
                className={state.theme === "light" ? "active" : ""}
                onClick={() => update((s) => ({ ...s, theme: "light" }))}
              >
                <Sun size={22} />
                Светлая
              </button>
              <button
                className={state.theme === "dark" ? "active" : ""}
                onClick={() => update((s) => ({ ...s, theme: "dark" }))}
              >
                <Moon size={22} />
                Тёмная
              </button>
            </div>
            <label className="bite-toggle">
              <input
                type="checkbox"
                checked={state.bite}
                onChange={(e) =>
                  update((s) => ({ ...s, bite: e.target.checked }))
                }
              />
              <div>
                <strong>Учиться небольшими порциями</strong>
                <small>Одна часть урока на экране. Место запоминается.</small>
              </div>
            </label>
          </section>
          <section className="card">
            <h3>
              <ShieldCheck size={18} /> Как хранится обучение
            </h3>
            <p>
              Локально, в IndexedDB этого браузера. Регистрация и интернет для
              материалов не нужны. Запускай приложение по одному адресу:{" "}
              <strong>{location.origin + location.pathname}</strong>.
            </p>
            <p>
              Очистка данных сайта, приватное окно, другой браузер или порт
              создают отдельное хранилище. Регулярно скачивай копию. После
              сохранения можно закрыть вкладку.
            </p>
            <p className="muted">
              Курс и расчёты работают без внешнего ИИ. Портфолио и закрытые
              задания не являются независимым подтверждением квалификации.
            </p>
          </section>
        </div>
      </div>
    </>
  );
}
