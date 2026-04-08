// Re-export backend types used throughout the frontend
export type {
  Topic,
  Difficulty,
  Question,
  Choice,
  AnswerResult,
  Score,
  SessionRecord,
  SessionAnswer,
  QuestionId,
} from "@/backend.d";

import type { Difficulty as DiffType, Topic as TopicType } from "@/backend.d";
import { Difficulty as DifficultyEnum } from "@/backend.d";
export { DifficultyEnum };

// Display helpers — Topic uses __kind__ discriminant
export const topicLabel = (topic: TopicType): string => {
  switch (topic.__kind__) {
    case "procedures":
      return "Procedures";
    case "rulesOfConduct":
      return "Rules of Conduct";
    case "penalLaw":
      return "Penal Law";
    case "criminalProcedure":
      return "Criminal Procedure Law";
    case "supervisoryPrinciples":
      return "Supervisory Principles";
    case "administrativeGuide":
      return "Administrative Guide";
    case "other":
      return (topic as { __kind__: "other"; other: string }).other;
    default:
      return "General";
  }
};

export const difficultyLabel = (difficulty: DiffType): string => {
  switch (difficulty) {
    case DifficultyEnum.easy:
      return "Easy";
    case DifficultyEnum.medium:
      return "Medium";
    case DifficultyEnum.hard:
      return "Hard";
    default:
      return "Unknown";
  }
};

export const difficultyVariant = (
  difficulty: DiffType,
): "easy" | "medium" | "hard" => {
  switch (difficulty) {
    case DifficultyEnum.easy:
      return "easy";
    case DifficultyEnum.medium:
      return "medium";
    case DifficultyEnum.hard:
      return "hard";
    default:
      return "medium";
  }
};

// All available topics for filter UI
export const ALL_TOPICS: Array<{ value: TopicType; label: string }> = [
  {
    value: { __kind__: "procedures", procedures: null } as TopicType,
    label: "Procedures",
  },
  {
    value: { __kind__: "rulesOfConduct", rulesOfConduct: null } as TopicType,
    label: "Rules of Conduct",
  },
  {
    value: { __kind__: "penalLaw", penalLaw: null } as TopicType,
    label: "Penal Law",
  },
  {
    value: {
      __kind__: "criminalProcedure",
      criminalProcedure: null,
    } as TopicType,
    label: "Criminal Procedure Law",
  },
  {
    value: {
      __kind__: "supervisoryPrinciples",
      supervisoryPrinciples: null,
    } as TopicType,
    label: "Supervisory Principles",
  },
  {
    value: {
      __kind__: "administrativeGuide",
      administrativeGuide: null,
    } as TopicType,
    label: "Administrative Guide",
  },
];

// All available difficulties for filter UI
export const ALL_DIFFICULTIES: Array<{ value: DiffType; label: string }> = [
  { value: DifficultyEnum.easy, label: "Easy" },
  { value: DifficultyEnum.medium, label: "Medium" },
  { value: DifficultyEnum.hard, label: "Hard" },
];

// Filter state used across quiz
export interface QuizFilters {
  difficulties: DiffType[];
  topic: TopicType | null; // null = All Topics
}

export const DEFAULT_FILTERS: QuizFilters = {
  difficulties: [
    DifficultyEnum.easy,
    DifficultyEnum.medium,
    DifficultyEnum.hard,
  ],
  topic: null,
};

// Local score tracked per session
export interface LocalScore {
  correct: number;
  total: number;
}
