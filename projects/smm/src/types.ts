export type Exercise =
  | {
      type: "single" | "multi";
      question: string;
      options: string[];
      answer: number[];
      explanation: string;
    }
  | {
      type: "number";
      question: string;
      answer: number;
      tolerance: number;
      explanation: string;
    }
  | {
      type: "order";
      question: string;
      items: string[];
      answer: string[];
      explanation: string;
    }
  | {
      type: "match";
      question: string;
      pairs: [string, string][];
      explanation: string;
    };
export interface Lesson {
  id: number;
  module: number;
  title: string;
  goal: string;
  theory: string[];
  examples: string[];
  task: string;
  steps: string[];
  model: string;
  mistakes: string[];
  rubric: string[];
  simple: string;
  memo: string;
  exercise: Exercise;
  minutes: number;
}
export interface Module {
  id: number;
  title: string;
  description: string;
  color: string;
  skill: string;
}
export interface Work {
  draft: string;
  rubric: boolean[];
  quizPassed: boolean;
  quizFeedback?: string;
  answer?: string | number[] | string[];
  complete: boolean;
  completedAt?: string;
  note: string;
  bookmark: boolean;
  section: number;
}
export interface Attachment {
  id: string;
  name: string;
  type: string;
  data: string;
  size: number;
  piece: string;
}
export interface PortfolioPiece {
  id: string;
  title: string;
  body: string;
  kind: "training" | "real";
  permission: boolean;
  files: Attachment[];
}
export interface PlanRow {
  id: string;
  date: string;
  platform: string;
  theme: string;
  format: string;
  goal: string;
  owner: string;
  status: string;
}
export interface State {
  version: 1;
  works: Record<string, Work>;
  lastLesson: number;
  theme: "light" | "dark";
  bite: boolean;
  pieces: PortfolioPiece[];
  plan: PlanRow[];
  sim: Record<string, number>;
  tasks: Record<string, string>;
  labReport: string;
  labExercise?: { answer: string; passed: boolean; feedback?: string };
  real: Record<string, boolean>;
  startedAt: string;
  updatedAt: string;
}
