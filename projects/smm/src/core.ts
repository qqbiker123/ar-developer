import { openDB } from "idb";
import type { Exercise, State, Work } from "./types";
export const emptyWork = (): Work => ({
  draft: "",
  rubric: [],
  quizPassed: false,
  complete: false,
  note: "",
  bookmark: false,
  section: 0,
});
export const newState = (): State => ({
  version: 1,
  works: {},
  lastLesson: 1,
  theme: "light",
  bite: false,
  pieces: [],
  plan: [],
  sim: {},
  tasks: {},
  labReport: "",
  real: {},
  startedAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
});
export const dbPromise = () =>
  openDB("smm-academy", 1, {
    upgrade(db) {
      db.createObjectStore("state");
    },
  });
export async function readState() {
  const db = await dbPromise();
  try {
    return {
      ...newState(),
      ...((await db.get("state", "main")) as State | undefined),
    };
  } finally {
    db.close();
  }
}
export async function writeState(state: State) {
  const db = await dbPromise();
  try {
    await db.put("state", state, "main");
  } finally {
    db.close();
  }
}
export const rate = (n: number, d: number) => (d > 0 ? (n / d) * 100 : 0);
export function checkExercise(ex: Exercise, value: unknown): boolean {
  if (ex.type === "number") {
    const n = Number(String(value).trim().replace(",", "."));
    return (
      String(value).trim() !== "" &&
      Number.isFinite(n) &&
      Math.abs(n - ex.answer) <= ex.tolerance
    );
  }
  if (ex.type === "order")
    return (
      Array.isArray(value) &&
      JSON.stringify(value) === JSON.stringify(ex.answer)
    );
  if (ex.type === "match")
    return Array.isArray(value) && ex.pairs.every((p, i) => value[i] === p[1]);
  return (
    Array.isArray(value) &&
    [...value].sort().join(",") === [...ex.answer].sort().join(",")
  );
}
export function canComplete(work: Work, rubricCount: number) {
  return (
    work.quizPassed &&
    work.draft.trim().length > 0 &&
    work.rubric.length === rubricCount &&
    work.rubric.every(Boolean)
  );
}
export function validateBackup(input: unknown): State {
  const obj = input as { app?: string; state?: State };
  const s = obj?.state;
  if (
    obj?.app !== "smm-academy" ||
    !s ||
    s.version !== 1 ||
    typeof s.works !== "object" ||
    !s.works ||
    Array.isArray(s.works) ||
    !Array.isArray(s.pieces) ||
    !Array.isArray(s.plan)
  )
    throw new Error("Это не резервная копия SMM Academy версии 1.");
  if (
    !["light", "dark"].includes(s.theme) ||
    typeof s.bite !== "boolean" ||
    !Number.isInteger(s.lastLesson) ||
    s.lastLesson < 1 ||
    s.lastLesson > 60 ||
    typeof s.startedAt !== "string"
  )
    throw new Error("Некорректные настройки в копии.");
  for (const [id, w] of Object.entries(s.works)) {
    if (
      !/^([1-9]|[1-5][0-9]|60)$/.test(id) ||
      !w ||
      typeof w.draft !== "string" ||
      typeof w.note !== "string" ||
      typeof w.complete !== "boolean" ||
      typeof w.quizPassed !== "boolean" ||
      typeof w.bookmark !== "boolean" ||
      !Number.isInteger(w.section) ||
      !Array.isArray(w.rubric) ||
      w.rubric.some((b) => typeof b !== "boolean")
    )
      throw new Error("Повреждены результаты уроков.");
    if (
      w.answer !== undefined &&
      !(
        typeof w.answer === "string" ||
        (Array.isArray(w.answer) &&
          w.answer.every((v) => typeof v === "string" || typeof v === "number"))
      )
    )
      throw new Error("Повреждён ответ упражнения.");
    if (w.complete && !canComplete(w, 3))
      throw new Error("Завершённый урок не содержит всех результатов.");
  }
  for (const p of s.pieces) {
    if (
      !p ||
      typeof p.id !== "string" ||
      typeof p.title !== "string" ||
      typeof p.body !== "string" ||
      !["training", "real"].includes(p.kind) ||
      typeof p.permission !== "boolean" ||
      !Array.isArray(p.files)
    )
      throw new Error("Повреждён элемент портфолио.");
    for (const f of p.files)
      if (
        typeof f.id !== "string" ||
        typeof f.type !== "string" ||
        typeof f.piece !== "string" ||
        typeof f.name !== "string" ||
        typeof f.data !== "string" ||
        !/^data:[^,]*;base64,[a-zA-Z0-9+/=]*$/.test(f.data) ||
        !Number.isFinite(f.size) ||
        f.size < 0 ||
        f.size > 8 * 1024 * 1024
      )
        throw new Error("Повреждён прикреплённый файл.");
  }
  for (const p of s.plan)
    for (const key of [
      "id",
      "date",
      "platform",
      "theme",
      "format",
      "goal",
      "owner",
      "status",
    ] as const)
      if (typeof p?.[key] !== "string")
        throw new Error("Повреждён контент-план.");
  for (const key of ["sim", "tasks", "real"] as const)
    if (!s[key] || typeof s[key] !== "object" || Array.isArray(s[key]))
      throw new Error("Повреждены данные тренажёра.");
  if (
    Object.values(s.sim).some((v) => !Number.isInteger(v) || v < 0 || v > 2) ||
    Object.values(s.tasks).some((v) => typeof v !== "string") ||
    Object.values(s.real).some((v) => typeof v !== "boolean") ||
    typeof s.labReport !== "string"
  )
    throw new Error("Некорректные результаты практики.");
  if (
    s.labExercise &&
    (typeof s.labExercise.answer !== "string" ||
      typeof s.labExercise.passed !== "boolean")
  )
    throw new Error("Повреждён расчёт лаборатории.");
  return { ...newState(), ...s, updatedAt: new Date().toISOString() };
}
export function download(
  name: string,
  text: string,
  type = "application/json",
) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
export const escapeHTML = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );
export const toCSV = (rows: string[][]) =>
  "\uFEFF" +
  rows
    .map((row) =>
      row
        .map(
          (s) =>
            '"' +
            (String(s).match(/^[=+@\-\t\r]/) ? "'" + s : s).replaceAll(
              '"',
              '""',
            ) +
            '"',
        )
        .join(";"),
    )
    .join("\r\n");
