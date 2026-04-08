import { createActor } from "@/backend";
import type { Difficulty, Topic } from "@/backend.d";
import type { AnswerResult, Question, Score, SessionRecord } from "@/types";
import { useActor } from "@caffeineai/core-infrastructure";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

type ActorMethods = {
  getRandomQuestion: (
    difficultyFilter: Difficulty | null,
    topicFilter: Topic | null,
  ) => Promise<Question | null>;
  getQuestion: (id: bigint) => Promise<Question | null>;
  submitAnswer: (
    questionId: bigint,
    choiceLabel: string,
  ) => Promise<AnswerResult | null>;
  getMyScore: () => Promise<Score>;
  listQuestions: () => Promise<Question[]>;
  startSession: (
    topicFilter: Topic | null,
    difficultyFilter: Difficulty | null,
  ) => Promise<bigint>;
  endSession: (sessionId: bigint) => Promise<void>;
  getMyHistory: () => Promise<SessionRecord[]>;
};

function useBackendActor() {
  return useActor(createActor as Parameters<typeof useActor>[0]);
}

export function useRandomQuestion(
  difficultyFilter: Difficulty | null,
  topicFilter: Topic | null,
) {
  const { actor, isFetching } = useBackendActor();
  return useQuery<Question | null>({
    queryKey: [
      "randomQuestion",
      difficultyFilter,
      topicFilter ? JSON.stringify(topicFilter) : null,
    ],
    queryFn: async () => {
      if (!actor) return null;
      const result = await (actor as unknown as ActorMethods).getRandomQuestion(
        difficultyFilter,
        topicFilter,
      );
      return result ?? null;
    },
    enabled: !!actor && !isFetching,
    staleTime: 0,
  });
}

export function useQuestion(id: bigint | null) {
  const { actor, isFetching } = useBackendActor();
  return useQuery<Question | null>({
    queryKey: ["question", id?.toString()],
    queryFn: async () => {
      if (!actor || id === null) return null;
      const result = await (actor as unknown as ActorMethods).getQuestion(id);
      return result ?? null;
    },
    enabled: !!actor && !isFetching && id !== null,
  });
}

export function useMyScore() {
  const { actor, isFetching } = useBackendActor();
  return useQuery<Score>({
    queryKey: ["myScore"],
    queryFn: async () => {
      if (!actor) return { totalAnswered: 0n, totalCorrect: 0n };
      return (actor as unknown as ActorMethods).getMyScore();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useSubmitAnswer() {
  const queryClient = useQueryClient();
  const { actor } = useBackendActor();

  return useMutation<
    AnswerResult | null,
    Error,
    { questionId: bigint; choiceKey: string }
  >({
    mutationFn: async ({ questionId, choiceKey }) => {
      if (!actor) throw new Error("Actor not ready");
      const res = await (actor as unknown as ActorMethods).submitAnswer(
        questionId,
        choiceKey,
      );
      return res ?? null;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["myScore"] });
    },
  });
}

export function useListQuestions() {
  const { actor, isFetching } = useBackendActor();
  return useQuery<Question[]>({
    queryKey: ["listQuestions"],
    queryFn: async () => {
      if (!actor) return [];
      return (actor as unknown as ActorMethods).listQuestions();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useStartSession() {
  const { actor } = useBackendActor();

  return useMutation<
    bigint,
    Error,
    { topicFilter: Topic | null; difficultyFilter: Difficulty | null }
  >({
    mutationFn: async ({ topicFilter, difficultyFilter }) => {
      if (!actor) throw new Error("Actor not ready");
      return (actor as unknown as ActorMethods).startSession(
        topicFilter,
        difficultyFilter,
      );
    },
  });
}

export function useEndSession() {
  const { actor } = useBackendActor();

  return useMutation<void, Error, { sessionId: bigint }>({
    mutationFn: async ({ sessionId }) => {
      if (!actor) throw new Error("Actor not ready");
      return (actor as unknown as ActorMethods).endSession(sessionId);
    },
  });
}

export function useMyHistory() {
  const { actor, isFetching } = useBackendActor();
  return useQuery<SessionRecord[]>({
    queryKey: ["myHistory"],
    queryFn: async () => {
      if (!actor) return [];
      return (actor as unknown as ActorMethods).getMyHistory();
    },
    enabled: !!actor && !isFetching,
  });
}
