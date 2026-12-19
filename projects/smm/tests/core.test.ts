import "fake-indexeddb/auto";
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  canComplete,
  checkExercise,
  emptyWork,
  escapeHTML,
  newState,
  rate,
  readState,
  toCSV,
  validateBackup,
  writeState,
} from "../src/core.ts";
import { lessons, modules } from "../src/data/curriculum.ts";
import {
  engagements,
  posts,
  scenarios,
  summarize,
} from "../src/data/practice.ts";
test("60 заполненных уроков, 12 последовательных модулей и 120 часов", () => {
  assert.equal(lessons.length, 60);
  assert.equal(modules.length, 12);
  for (let i = 0; i < 60; i++) {
    const l = lessons[i];
    assert.equal(l.id, i + 1);
    assert.equal(l.module, Math.floor(i / 5) + 1);
    assert.ok(l.theory.join(" ").length > 550, l.title);
    assert.ok(l.examples.length >= 2, l.title);
    assert.ok(l.steps.length >= 4, l.title);
    assert.equal(l.rubric.length, 3);
    assert.ok(l.model.length > 150, l.title);
    assert.ok(l.simple.length > 40);
    assert.ok(l.memo.length > 15);
  }
  assert.equal(
    lessons.reduce((s, l) => s + l.minutes, 0),
    7200,
  );
});
test("каждый закрытый вопрос принимает эталон и отвергает неверный ответ", () => {
  for (const l of lessons) {
    const e = l.exercise;
    const correct =
      e.type === "number"
        ? e.answer
        : e.type === "match"
          ? e.pairs.map((p) => p[1])
          : e.answer;
    assert.equal(checkExercise(e, correct), true, l.title);
    const wrong =
      e.type === "number"
        ? e.answer + 100
        : e.type === "match"
          ? e.pairs.map(() => "")
          : [];
    assert.equal(checkExercise(e, wrong), false, l.title);
  }
});
test("дробные ответы с запятой и пустое поле", () => {
  const e = lessons[44].exercise;
  assert.equal(checkExercise(e, "0,6"), true);
  assert.equal(checkExercise(e, ""), false);
  assert.equal(checkExercise(e, "не знаю"), false);
});
test("множественный выбор требует полного совпадения", () => {
  const ex = lessons[3].exercise;
  assert.equal(checkExercise(ex, [3, 1, 0]), true);
  assert.equal(checkExercise(ex, [0, 1]), false);
  assert.equal(checkExercise(ex, [0, 1, 2, 3]), false);
});
test("завершение требует проверки, ответа и трёх критериев", () => {
  const w = emptyWork();
  assert.equal(canComplete(w, 3), false);
  w.quizPassed = true;
  w.draft = "Мой план";
  w.rubric = [true, true, false];
  assert.equal(canComplete(w, 3), false);
  w.rubric = [true, true, true];
  assert.equal(canComplete(w, 3), true);
});
test("данные аналитики согласованы", () => {
  assert.equal(new Set(posts.map((p) => p.id)).size, posts.length);
  for (const p of posts) {
    assert.ok(p.impressions >= p.reach);
    assert.ok(p.reach > 0);
    assert.ok(p.clicks <= p.impressions);
    assert.ok(p.orders <= p.clicks);
    assert.ok(p.revenue >= 0);
    assert.ok(engagements(p) <= p.reach);
  }
});
test("формулы CTR, ER и взвешенная агрегация", () => {
  assert.equal(rate(80, 4000), 2);
  assert.equal(rate(100, 2000), 5);
  const selected = posts.filter((p) => p.account === "Базилик");
  const s = summarize(selected);
  assert.equal(
    s.er,
    (selected.reduce((n, p) => n + engagements(p), 0) /
      selected.reduce((n, p) => n + p.reach, 0)) *
      100,
  );
  assert.equal(s.ctr, (s.clicks / s.impressions) * 100);
  assert.equal(s.cpc, s.cost / s.clicks);
});
test("все сценарии содержат разные последствия и учитывают срок", () => {
  assert.equal(scenarios.length, 6);
  for (const s of scenarios) {
    assert.equal(s.choices.length, 3);
    assert.ok(s.choices.some((c) => c.quality > 0 && c.minutes <= s.time));
    assert.ok(s.choices.some((c) => c.quality < 0));
    assert.ok(s.choices.every((c) => c.result.length > 80));
  }
});
test("резервная копия без потерь переносит работы, файлы и тренажёр", () => {
  const s = newState();
  s.works[1] = {
    ...emptyWork(),
    draft: "Текст",
    note: "Заметка",
    bookmark: true,
  };
  s.sim.move = 0;
  s.pieces = [
    {
      id: "p",
      title: "Моя работа",
      body: "Кейс",
      kind: "training",
      permission: false,
      files: [
        {
          id: "f",
          piece: "p",
          type: "text/plain",
          name: "текст.txt",
          data: "data:text/plain;base64,0J/RgNC40LLQtdGC",
          size: 12,
        },
      ],
    },
  ];
  const restored = validateBackup(
    JSON.parse(JSON.stringify({ app: "smm-academy", state: s })),
  );
  assert.deepEqual(restored.pieces, s.pieces);
  assert.deepEqual(restored.works, s.works);
  assert.deepEqual(restored.sim, s.sim);
});
test("импорт отвергает чужие и повреждённые данные", () => {
  assert.throws(() => validateBackup({}));
  const s = newState();
  s.pieces = [{ id: "a" } as never];
  assert.throws(() => validateBackup({ app: "smm-academy", state: s }));
  const t = newState();
  t.works[1] = { ...emptyWork(), complete: true };
  assert.throws(() => validateBackup({ app: "smm-academy", state: t }));
  const u = newState();
  u.sim.move = 8;
  assert.throws(() => validateBackup({ app: "smm-academy", state: u }));
});
test("IndexedDB сохраняет состояние между закрытием и повторным открытием", async () => {
  const s = newState();
  s.works[7] = {
    ...emptyWork(),
    draft: "Сегменты",
    note: "Продолжить с примеров",
    section: 1,
  };
  s.lastLesson = 7;
  await writeState(s);
  const loaded = await readState();
  assert.deepEqual(loaded, s);
  loaded.works[7].draft += " — обновление";
  await writeState(loaded);
  assert.equal((await readState()).works[7].draft, "Сегменты — обновление");
});
test("экспорт экранирует HTML и CSV с формулами и переводами строки", () => {
  assert.equal(
    escapeHTML('<script>"x"</script>'),
    "&lt;script&gt;&quot;x&quot;&lt;/script&gt;",
  );
  const csv = toCSV([
    ["=1+1", "Идея; новая", "строка\nдва", 'текст "с кавычками"'],
  ]);
  assert.ok(csv.includes('"\'=1+1"'));
  assert.ok(csv.includes('"Идея; новая"'));
  assert.ok(csv.includes('"текст ""с кавычками"""'));
});
test("бюджет размещений ЛанчGo совпадает с проектным брифом", () => {
  const s = summarize(posts.filter((p) => p.account === "ЛанчGo"));
  assert.equal(s.cost, 18000);
  assert.equal(s.cost + 8000 + 4000, 30000);
});
