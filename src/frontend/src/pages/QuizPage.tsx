import { Layout } from "@/components/Layout";
import {
  useEndSession,
  useRandomQuestion,
  useStartSession,
  useSubmitAnswer,
} from "@/hooks/useQuiz";
import type {
  AnswerResult,
  Choice,
  Difficulty,
  Question,
  Topic,
} from "@/types";
import {
  ALL_DIFFICULTIES,
  ALL_TOPICS,
  DEFAULT_FILTERS,
  DifficultyEnum,
  type LocalScore,
  type QuizFilters,
  difficultyLabel,
  difficultyVariant,
  topicLabel,
} from "@/types";
import {
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  RotateCcw,
  Settings,
  X,
  XCircle,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

function getSingleDifficulty(filters: QuizFilters): Difficulty | null {
  if (filters.difficulties.length === 3) return null;
  if (filters.difficulties.length === 1) return filters.difficulties[0];
  return null;
}

interface FilterPanelProps {
  filters: QuizFilters;
  onFiltersChange: (f: QuizFilters) => void;
  onClose: () => void;
}

function FilterPanel({ filters, onFiltersChange, onClose }: FilterPanelProps) {
  const toggleDifficulty = (d: Difficulty) => {
    const has = filters.difficulties.includes(d);
    const next = has
      ? filters.difficulties.filter((x) => x !== d)
      : [...filters.difficulties, d];
    if (next.length === 0) return;
    onFiltersChange({ ...filters, difficulties: next });
  };

  const setTopic = (t: Topic | null) => {
    onFiltersChange({ ...filters, topic: t });
  };

  return (
    <div
      className="w-full bg-card border border-border rounded-lg p-4 flex flex-col gap-4 shadow-elevated"
      data-ocid="filter-panel"
    >
      <div className="flex items-center justify-between">
        <h2 className="font-display font-bold text-foreground text-sm tracking-tight">
          Filter Questions
        </h2>
        <button
          type="button"
          onClick={onClose}
          className="w-7 h-7 flex items-center justify-center rounded-md hover:bg-muted/60 text-muted-foreground hover:text-foreground transition-colors duration-150"
          aria-label="Close filter panel"
          data-ocid="filter-close"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {/* Difficulty checkboxes */}
      <div>
        <p className="text-label text-muted-foreground text-[10px] uppercase tracking-widest mb-2">
          Difficulty
        </p>
        <div className="flex flex-wrap gap-2" data-ocid="difficulty-filters">
          {ALL_DIFFICULTIES.map(({ value, label }) => {
            const checked = filters.difficulties.includes(value);
            return (
              <button
                key={value}
                type="button"
                onClick={() => toggleDifficulty(value)}
                aria-pressed={checked}
                data-ocid={`difficulty-${value}`}
                className={`
                  flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-xs font-bold transition-all duration-150
                  ${
                    checked
                      ? value === DifficultyEnum.easy
                        ? "bg-emerald-500/15 border-emerald-500/50 text-emerald-400"
                        : value === DifficultyEnum.medium
                          ? "bg-amber-500/15 border-amber-500/50 text-amber-400"
                          : "bg-destructive/15 border-destructive/50 text-destructive"
                      : "bg-muted/40 border-border text-muted-foreground hover:border-border/80"
                  }
                `}
              >
                {checked && (
                  <span className="w-1.5 h-1.5 rounded-full bg-current" />
                )}
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Topic radio buttons */}
      <div>
        <p className="text-label text-muted-foreground text-[10px] uppercase tracking-widest mb-2">
          Topic
        </p>
        <div className="flex flex-col gap-1" data-ocid="topic-filters">
          <label className="flex items-center gap-2 cursor-pointer group">
            <input
              type="radio"
              name="topic"
              checked={filters.topic === null}
              onChange={() => setTopic(null)}
              className="accent-primary"
              data-ocid="topic-all"
            />
            <span
              className={`text-sm font-medium transition-colors duration-150 ${filters.topic === null ? "text-foreground" : "text-muted-foreground group-hover:text-foreground"}`}
            >
              All Topics
            </span>
          </label>
          {ALL_TOPICS.map(({ value, label }) => (
            <label
              key={label}
              className="flex items-center gap-2 cursor-pointer group"
            >
              <input
                type="radio"
                name="topic"
                checked={
                  filters.topic !== null &&
                  filters.topic.__kind__ === value.__kind__
                }
                onChange={() => setTopic(value)}
                className="accent-primary"
                data-ocid={`topic-${value.__kind__}`}
              />
              <span
                className={`text-sm font-medium transition-colors duration-150 ${
                  filters.topic !== null &&
                  filters.topic.__kind__ === value.__kind__
                    ? "text-foreground"
                    : "text-muted-foreground group-hover:text-foreground"
                }`}
              >
                {label}
              </span>
            </label>
          ))}
        </div>
      </div>
    </div>
  );
}

interface FilterBadgesProps {
  filters: QuizFilters;
  onClear: () => void;
}

function FilterBadges({ filters, onClear }: FilterBadgesProps) {
  const isDefault = filters.difficulties.length === 3 && filters.topic === null;
  if (isDefault) return null;

  const badges: string[] = [];
  if (filters.difficulties.length < 3) {
    for (const d of filters.difficulties) {
      badges.push(difficultyLabel(d));
    }
  }
  if (filters.topic !== null) {
    badges.push(topicLabel(filters.topic));
  }

  return (
    <div
      className="w-full mb-3 flex items-center flex-wrap gap-2"
      data-ocid="active-filters"
    >
      <span className="text-label text-[10px] text-muted-foreground uppercase tracking-widest">
        Filters:
      </span>
      {badges.map((b) => (
        <span
          key={b}
          className="inline-flex items-center px-2 py-0.5 rounded-full bg-primary/15 border border-primary/30 text-primary text-xs font-bold"
        >
          {b}
        </span>
      ))}
      <button
        type="button"
        onClick={onClear}
        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-border bg-muted/60 text-muted-foreground hover:text-foreground text-xs transition-colors duration-150"
        data-ocid="clear-filters"
        aria-label="Clear all filters"
      >
        <X className="w-3 h-3" aria-hidden="true" />
        Clear
      </button>
    </div>
  );
}

export default function QuizPage() {
  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(null);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [result, setResult] = useState<AnswerResult | null>(null);
  const [localScore, setLocalScore] = useState<LocalScore>({
    correct: 0,
    total: 0,
  });
  const [questionNumber, setQuestionNumber] = useState(1);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState<QuizFilters>(DEFAULT_FILTERS);
  const [sessionId, setSessionId] = useState<bigint | null>(null);

  const isAnswered = result !== null;
  const answerSectionRef = useRef<HTMLDivElement>(null);

  const difficultyFilter = getSingleDifficulty(filters);
  const topicFilter = filters.topic;

  const {
    data: fetched,
    isLoading,
    isError,
    refetch,
  } = useRandomQuestion(difficultyFilter, topicFilter);
  const submitAnswer = useSubmitAnswer();
  const startSession = useStartSession();
  const endSession = useEndSession();

  const startSessionMutate = startSession.mutateAsync;

  // Start a new session on mount
  useEffect(() => {
    startSessionMutate({ topicFilter: null, difficultyFilter: null })
      .then((id) => setSessionId(id))
      .catch(() => {});
  }, [startSessionMutate]);

  // Sync fetched question into state (only when not answered)
  useEffect(() => {
    if (fetched && !isAnswered) {
      setCurrentQuestion(fetched);
    }
  }, [fetched, isAnswered]);

  const handleFiltersChange = useCallback((newFilters: QuizFilters) => {
    setFilters(newFilters);
    setSelectedKey(null);
    setResult(null);
    setCurrentQuestion(null);
  }, []);

  const handleSelect = useCallback(
    async (choice: Choice) => {
      if (isAnswered || !currentQuestion) return;
      setSelectedKey(choice.key);
      try {
        const res = await submitAnswer.mutateAsync({
          questionId: currentQuestion.id,
          choiceKey: choice.key,
        });
        if (res === null) {
          setSelectedKey(null);
          return;
        }
        setResult(res);
        setLocalScore((prev) => ({
          correct: prev.correct + (res.isCorrect ? 1 : 0),
          total: prev.total + 1,
        }));
        setTimeout(() => {
          answerSectionRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "nearest",
          });
        }, 100);
      } catch {
        setSelectedKey(null);
      }
    },
    [isAnswered, currentQuestion, submitAnswer],
  );

  const handleNext = useCallback(() => {
    setSelectedKey(null);
    setResult(null);
    setCurrentQuestion(null);
    setQuestionNumber((n) => n + 1);
    void refetch();
  }, [refetch]);

  const handleRestart = useCallback(() => {
    if (sessionId !== null) {
      void endSession.mutateAsync({ sessionId }).catch(() => {});
    }
    startSession
      .mutateAsync({
        topicFilter: filters.topic,
        difficultyFilter: getSingleDifficulty(filters),
      })
      .then((id) => setSessionId(id))
      .catch(() => {});

    setLocalScore({ correct: 0, total: 0 });
    setSelectedKey(null);
    setResult(null);
    setCurrentQuestion(null);
    setQuestionNumber(1);
    void refetch();
  }, [refetch, sessionId, endSession, startSession, filters]);

  const pct =
    localScore.total > 0
      ? Math.round((localScore.correct / localScore.total) * 100)
      : null;

  const diffVariant = currentQuestion
    ? difficultyVariant(currentQuestion.difficulty)
    : null;

  const noQuestionsMatch =
    !isLoading && !isError && fetched === null && currentQuestion === null;

  return (
    <Layout localScore={localScore}>
      <div className="flex-1 flex flex-col items-center justify-start px-4 py-6 pb-24 max-w-2xl mx-auto w-full">
        {/* Filter toggle + badges row */}
        <div className="w-full mb-3 flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <FilterBadges
              filters={filters}
              onClear={() => handleFiltersChange(DEFAULT_FILTERS)}
            />
          </div>
          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            className={`flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-xs font-medium transition-all duration-150 ${
              showFilters
                ? "bg-primary/15 border-primary/40 text-primary"
                : "bg-muted/60 border-border text-muted-foreground hover:text-foreground"
            }`}
            aria-expanded={showFilters}
            aria-label="Toggle filter settings"
            data-ocid="filter-toggle"
          >
            <Settings className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Filters</span>
          </button>
        </div>

        {/* Collapsible filter panel */}
        {showFilters && (
          <div className="w-full mb-4">
            <FilterPanel
              filters={filters}
              onFiltersChange={handleFiltersChange}
              onClose={() => setShowFilters(false)}
            />
          </div>
        )}

        {/* Score bar */}
        {localScore.total > 0 && (
          <div
            className="w-full mb-4 flex items-center justify-between bg-card border border-border rounded-md px-4 py-2"
            data-ocid="score-bar"
          >
            <span className="font-mono text-sm font-bold text-foreground">
              SCORE: <span className="text-accent">{localScore.correct}</span>
              <span className="text-muted-foreground">
                {" "}
                / {localScore.total}
              </span>
            </span>
            {pct !== null && (
              <span
                className={`text-label text-xs font-bold ${pct >= 70 ? "text-accent" : "text-destructive"}`}
              >
                {pct}%
              </span>
            )}
          </div>
        )}

        {/* No questions match filters */}
        {noQuestionsMatch && (
          <div
            className="w-full question-card p-8 flex flex-col items-center gap-4 text-center"
            data-ocid="no-questions-state"
          >
            <div className="w-12 h-12 rounded-full bg-muted/60 border border-border flex items-center justify-center">
              <AlertCircle
                className="w-6 h-6 text-muted-foreground"
                aria-hidden="true"
              />
            </div>
            <div>
              <p className="font-display font-bold text-foreground text-lg">
                No questions found
              </p>
              <p className="text-muted-foreground text-sm mt-1">
                No questions match the current filter combination. Try adjusting
                your difficulty or topic selection.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                handleFiltersChange(DEFAULT_FILTERS);
                setShowFilters(true);
              }}
              className="button-primary bg-primary text-primary-foreground px-5 py-2 text-sm mt-1"
              data-ocid="adjust-filters-btn"
            >
              Adjust Filters
            </button>
          </div>
        )}

        {/* Loading state */}
        {(isLoading || (!currentQuestion && !isError && !noQuestionsMatch)) && (
          <div
            className="w-full question-card p-6 flex flex-col gap-4 animate-pulse"
            data-ocid="question-loading"
            aria-busy="true"
            aria-label="Loading question"
          >
            <div className="flex gap-2 mb-2">
              <div className="h-5 w-32 rounded bg-muted" />
              <div className="h-5 w-14 rounded bg-muted" />
            </div>
            <div className="h-6 w-full rounded bg-muted" />
            <div className="h-6 w-5/6 rounded bg-muted" />
            <div className="h-6 w-3/4 rounded bg-muted" />
            <div className="mt-4 flex flex-col gap-3">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-14 rounded-md bg-muted" />
              ))}
            </div>
          </div>
        )}

        {/* Error state */}
        {isError && (
          <div
            className="w-full question-card p-8 flex flex-col items-center gap-4 text-center"
            data-ocid="question-error"
          >
            <AlertCircle
              className="w-10 h-10 text-destructive"
              aria-hidden="true"
            />
            <div>
              <p className="font-display font-bold text-foreground text-lg">
                Failed to load question
              </p>
              <p className="text-muted-foreground text-sm mt-1">
                Check your connection and try again.
              </p>
            </div>
            <button
              type="button"
              onClick={handleNext}
              className="button-primary bg-primary text-primary-foreground px-5 py-2 text-sm mt-2"
              data-ocid="retry-btn"
            >
              Try Again
            </button>
          </div>
        )}

        {/* Question card */}
        {currentQuestion && !isLoading && (
          <div className="w-full question-card" data-ocid="question-card">
            <div className="flex items-center justify-between gap-2 px-5 pt-5 pb-3 border-b border-border/60">
              <span className="badge-topic">
                {topicLabel(currentQuestion.topic)}
              </span>
              <div className="flex items-center gap-2">
                <span className={`badge-${diffVariant ?? "medium"}`}>
                  {difficultyLabel(currentQuestion.difficulty)}
                </span>
                <span className="text-label text-muted-foreground text-[10px]">
                  Q{questionNumber}
                </span>
              </div>
            </div>

            <div className="px-5 pt-5 pb-4">
              <p
                className="font-display text-foreground text-lg md:text-xl font-bold leading-snug"
                data-ocid="question-text"
              >
                {currentQuestion.text}
              </p>
            </div>

            <div
              className="px-5 pb-5 flex flex-col gap-3"
              data-ocid="choices-list"
            >
              {currentQuestion.choices.map((choice) => {
                const isSelected = selectedKey === choice.key;
                const isCorrectChoice =
                  result?.correctChoiceLabel === choice.key;
                const isWrongSelected =
                  isAnswered && isSelected && !isCorrectChoice;
                const shouldHighlightCorrect = isAnswered && isCorrectChoice;

                let cardClass = "choice-card";
                if (!isAnswered && isSelected)
                  cardClass += " choice-card-selected";
                if (shouldHighlightCorrect)
                  cardClass = "choice-card choice-card-correct";
                if (isWrongSelected)
                  cardClass = "choice-card choice-card-incorrect";

                return (
                  <button
                    type="button"
                    key={choice.key}
                    className={`${cardClass} w-full text-left flex items-start gap-3`}
                    onClick={() => void handleSelect(choice)}
                    disabled={isAnswered || submitAnswer.isPending}
                    data-ocid={`choice-${choice.key.toLowerCase()}`}
                    aria-pressed={isSelected}
                    aria-disabled={isAnswered}
                  >
                    <span
                      className={`
                        flex-shrink-0 w-7 h-7 rounded-sm flex items-center justify-center
                        font-mono text-xs font-bold border transition-all duration-150
                        ${
                          shouldHighlightCorrect
                            ? "bg-accent/20 border-accent text-accent"
                            : isWrongSelected
                              ? "bg-destructive/20 border-destructive text-destructive"
                              : "bg-muted border-border text-muted-foreground"
                        }
                      `}
                    >
                      {choice.key}
                    </span>
                    <span className="flex-1 text-sm leading-snug pt-0.5 font-body text-card-foreground">
                      {choice.text}
                    </span>
                    {shouldHighlightCorrect && (
                      <CheckCircle2
                        className="flex-shrink-0 w-4 h-4 text-accent mt-0.5"
                        aria-hidden="true"
                      />
                    )}
                    {isWrongSelected && (
                      <XCircle
                        className="flex-shrink-0 w-4 h-4 text-destructive mt-0.5"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {isAnswered && result && (
              <div
                ref={answerSectionRef}
                className={`mx-5 mb-5 rounded-md border p-4 flex flex-col gap-2 transition-all duration-300 ${
                  result.isCorrect
                    ? "bg-accent/8 border-accent/30"
                    : "bg-destructive/8 border-destructive/30"
                }`}
                data-ocid="explanation-panel"
              >
                <div className="flex items-center gap-2">
                  {result.isCorrect ? (
                    <CheckCircle2
                      className="w-4 h-4 text-accent flex-shrink-0"
                      aria-hidden="true"
                    />
                  ) : (
                    <XCircle
                      className="w-4 h-4 text-destructive flex-shrink-0"
                      aria-hidden="true"
                    />
                  )}
                  <span
                    className={`text-label text-xs font-bold ${
                      result.isCorrect ? "text-accent" : "text-destructive"
                    }`}
                  >
                    {result.isCorrect ? "Correct" : "Incorrect"}
                  </span>
                </div>
                {result.explanation && (
                  <p className="text-sm text-foreground/90 leading-relaxed font-body">
                    {result.explanation}
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {/* Action bar */}
        {isAnswered && (
          <div
            className="fixed bottom-0 left-0 right-0 bg-card border-t border-border px-4 py-3 flex items-center justify-between gap-3 z-40"
            data-ocid="action-bar"
          >
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-mono text-sm font-bold text-foreground whitespace-nowrap">
                {localScore.correct} / {localScore.total}
              </span>
              {pct !== null && (
                <span
                  className={`text-label text-[10px] ${pct >= 70 ? "text-accent" : "text-destructive"}`}
                >
                  {pct}%
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 flex-shrink-0">
              <button
                type="button"
                onClick={handleRestart}
                className="flex items-center gap-1.5 px-3 py-2 rounded-md border border-border bg-muted/60 text-muted-foreground text-sm font-medium hover:text-foreground hover:border-border/80 transition-colors duration-150"
                data-ocid="restart-btn"
                aria-label="Restart quiz"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Restart</span>
              </button>

              <button
                type="button"
                onClick={handleNext}
                className="flex items-center gap-1.5 px-4 py-2 rounded-md bg-primary text-primary-foreground text-sm font-bold hover:opacity-90 active:scale-95 transition-all duration-150 shadow-md"
                data-ocid="next-btn"
              >
                Next
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
