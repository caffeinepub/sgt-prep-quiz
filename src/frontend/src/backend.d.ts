import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export type Timestamp = bigint;
export interface SessionRecord {
    id: bigint;
    startTime: Timestamp;
    totalCorrect: bigint;
    topic?: Topic;
    endTime: Timestamp;
    answers: Array<SessionAnswer>;
    difficulty?: Difficulty;
    totalAnswered: bigint;
}
export interface Score {
    totalCorrect: bigint;
    totalAnswered: bigint;
}
export type Topic = {
    __kind__: "procedures";
    procedures: null;
} | {
    __kind__: "other";
    other: string;
} | {
    __kind__: "rulesOfConduct";
    rulesOfConduct: null;
} | {
    __kind__: "supervisoryPrinciples";
    supervisoryPrinciples: null;
} | {
    __kind__: "penalLaw";
    penalLaw: null;
} | {
    __kind__: "administrativeGuide";
    administrativeGuide: null;
} | {
    __kind__: "criminalProcedure";
    criminalProcedure: null;
};
export interface SessionAnswer {
    selectedKey: string;
    correct: boolean;
    questionId: QuestionId;
}
export type QuestionId = bigint;
export interface Question {
    id: QuestionId;
    topic: Topic;
    difficulty: Difficulty;
    explanation: string;
    text: string;
    correctChoiceLabel: string;
    choices: Array<Choice>;
}
export interface Choice {
    key: string;
    text: string;
}
export interface AnswerResult {
    explanation: string;
    isCorrect: boolean;
    questionId: QuestionId;
    correctChoiceLabel: string;
}
export enum Difficulty {
    easy = "easy",
    hard = "hard",
    medium = "medium"
}
export interface backendInterface {
    addQuestion(text: string, topic: Topic, difficulty: Difficulty, choices: Array<Choice>, correctChoiceLabel: string, explanation: string): Promise<QuestionId>;
    endSession(sessionId: bigint): Promise<void>;
    getMyHistory(): Promise<Array<SessionRecord>>;
    getMyScore(): Promise<Score>;
    getQuestion(id: QuestionId): Promise<Question | null>;
    getRandomQuestion(difficultyFilter: Difficulty | null, topicFilter: Topic | null): Promise<Question | null>;
    listQuestions(): Promise<Array<Question>>;
    startSession(topicFilter: Topic | null, difficultyFilter: Difficulty | null): Promise<bigint>;
    submitAnswer(questionId: QuestionId, choiceLabel: string): Promise<AnswerResult | null>;
}
