import { Layout } from "@/components/Layout";
import { useMyHistory, useQuestion } from "@/hooks/useQuiz";
import type { Difficulty, SessionAnswer, SessionRecord, Topic } from "@/types";
import { difficultyLabel, topicLabel } from "@/types";
import { Link } from "@tanstack/react-router";
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  History,
  Shield,
  XCircle,
} from "lucide-react";
import { useState } from "react";

function topicLabelFromBackend(topic: Topic | undefined): string {
  if (!topic) return "All Topics";
  return topicLabel(topic);
}

function difficultyLabelFromBackend(diff: Difficulty | undefined): string {
  if (!diff) return "All Levels";
  return difficultyLabel(diff);
}

function formatDate(ts: bigint): string {
  const ms = Number(ts / 1_000_000n);
  return new Date(ms).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatTime(ts: bigint): string {
  const ms = Number(ts / 1_000_000n);
  return new Date(ms).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

function formatDuration(startTs: bigint, endTs: bigint): string {
  const secs = Number((endTs - startTs) / 1_000_000_000n);
  if (secs < 60) return `${secs}s`;
  const mins = Math.floor(secs / 60);
  const rem = secs % 60;
  return rem > 0 ? `${mins}m ${rem}s` : `${mins}m`;
}

function scoreColor(pct: number): string {
  if (pct >= 80) return "text-accent";
  if (pct >= 60) return "text-foreground";
  return "text-destructive";
}

// ─── Answer Row: loads question by id ─────────────────────────────────────
function AnswerRow({ answer }: { answer: SessionAnswer }) {
  const { data: question, isLoading } = useQuestion(answer.questionId);

  if (isLoading || !question) {
    return (
      <div className="rounded-md border border-border bg-card p-4 animate-pulse">
        <div className="h-4 w-3/4 bg-muted rounded mb-3" />
        <div className="flex flex-col gap-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-9 bg-muted rounded" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div
      className="rounded-md border border-border bg-card overflow-hidden"
      data-ocid="history-question-row"
    >
      {/* Question header */}
      <div className="px-4 pt-4 pb-3 border-b border-border/50 flex items-start gap-2">
        {answer.correct ? (
          <CheckCircle2
            className="w-4 h-4 text-accent flex-shrink-0 mt-0.5"
            aria-hidden="true"
          />
        ) : (
          <XCircle
            className="w-4 h-4 text-destructive flex-shrink-0 mt-0.5"
            aria-hidden="true"
          />
        )}
        <p className="text-sm font-body text-foreground leading-snug font-medium">
          {question.text}
        </p>
      </div>

      {/* Choices */}
      <div className="px-4 py-3 flex flex-col gap-2">
        {question.choices.map((choice) => {
          const isUserSelected = answer.selectedKey === choice.key;
          const isCorrectChoice = question.correctChoiceLabel === choice.key;

          let rowClass =
            "flex items-start gap-2.5 p-2.5 rounded border text-sm";
          if (isCorrectChoice) {
            rowClass += " border-accent/40 bg-accent/8";
          } else if (isUserSelected && !isCorrectChoice) {
            rowClass += " border-destructive/40 bg-destructive/8";
          } else {
            rowClass += " border-transparent bg-muted/30";
          }

          return (
            <div key={choice.key} className={rowClass}>
              <span
                className={`
                  flex-shrink-0 w-6 h-6 rounded-sm flex items-center justify-center
                  font-mono text-xs font-bold border
                  ${
                    isCorrectChoice
                      ? "bg-accent/20 border-accent text-accent"
                      : isUserSelected
                        ? "bg-destructive/20 border-destructive text-destructive"
                        : "bg-muted border-border text-muted-foreground"
                  }
                `}
              >
                {choice.key}
              </span>
              <span
                className={`flex-1 leading-snug pt-0.5 ${isCorrectChoice ? "text-accent" : "text-foreground/80"}`}
              >
                {choice.text}
              </span>
              {isCorrectChoice && (
                <CheckCircle2
                  className="flex-shrink-0 w-3.5 h-3.5 text-accent mt-0.5"
                  aria-hidden="true"
                />
              )}
              {isUserSelected && !isCorrectChoice && (
                <XCircle
                  className="flex-shrink-0 w-3.5 h-3.5 text-destructive mt-0.5"
                  aria-hidden="true"
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Explanation */}
      {question.explanation && (
        <div className="mx-4 mb-4 rounded border border-border/50 bg-muted/40 px-3 py-2">
          <p className="text-xs text-muted-foreground leading-relaxed">
            {question.explanation}
          </p>
        </div>
      )}
    </div>
  );
}

// ─── Session Detail ────────────────────────────────────────────────────────
function SessionDetail({ answers }: { answers: SessionAnswer[] }) {
  if (answers.length === 0) {
    return (
      <div className="py-4 text-center text-sm text-muted-foreground">
        No answers recorded for this session.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 pt-1" data-ocid="session-detail">
      {answers.map((a) => (
        <AnswerRow key={a.questionId.toString()} answer={a} />
      ))}
    </div>
  );
}

// ─── Session Row ───────────────────────────────────────────────────────────
function SessionRow({ session }: { session: SessionRecord }) {
  const [expanded, setExpanded] = useState(false);

  const total = Number(session.totalAnswered);
  const correct = Number(session.totalCorrect);
  const pct = total > 0 ? Math.round((correct / total) * 100) : 0;
  const topic = topicLabelFromBackend(session.topic);
  const difficulty = difficultyLabelFromBackend(session.difficulty);
  const date = formatDate(session.startTime);
  const time = formatTime(session.startTime);
  const durationStr =
    session.endTime > session.startTime
      ? formatDuration(session.startTime, session.endTime)
      : "In progress";

  return (
    <div
      className="rounded-lg border border-border bg-card overflow-hidden transition-all duration-200"
      data-ocid="session-row"
    >
      {/* Summary row — clickable */}
      <button
        type="button"
        className="w-full text-left px-4 py-4 flex items-start sm:items-center gap-4 hover:bg-muted/20 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        onClick={() => setExpanded((e) => !e)}
        aria-expanded={expanded}
        data-ocid="session-row-toggle"
      >
        {/* Date / time column */}
        <div className="flex flex-col gap-0.5 min-w-[90px] flex-shrink-0">
          <span className="font-mono text-xs font-bold text-foreground">
            {date}
          </span>
          <span className="text-[10px] text-muted-foreground">{time}</span>
        </div>

        {/* Middle: topic + difficulty */}
        <div className="flex-1 min-w-0 flex flex-col gap-1">
          <span className="badge-topic truncate inline-block max-w-[180px]">
            {topic}
          </span>
          <span
            className={`text-[10px] font-semibold uppercase tracking-wider ${
              difficulty === "Easy"
                ? "text-emerald-400"
                : difficulty === "Medium"
                  ? "text-primary"
                  : difficulty === "Hard"
                    ? "text-destructive"
                    : "text-muted-foreground"
            }`}
          >
            {difficulty}
          </span>
        </div>

        {/* Stats */}
        <div className="flex items-center gap-4 flex-shrink-0 text-right">
          <div className="flex flex-col items-end gap-0.5">
            <span
              className={`font-mono text-base font-bold leading-none ${scoreColor(pct)}`}
            >
              {pct}%
            </span>
            <span className="text-[10px] text-muted-foreground font-mono">
              {correct}/{total}
            </span>
          </div>

          <div className="hidden sm:flex flex-col items-end gap-0.5">
            <div className="flex items-center gap-1 text-muted-foreground">
              <Clock className="w-3 h-3" aria-hidden="true" />
              <span className="text-xs font-mono">{durationStr}</span>
            </div>
          </div>

          <div className="text-muted-foreground">
            {expanded ? (
              <ChevronUp className="w-4 h-4" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-4 h-4" aria-hidden="true" />
            )}
          </div>
        </div>
      </button>

      {/* Duration on mobile */}
      <div className="flex items-center gap-1 text-muted-foreground px-4 pb-3 sm:hidden -mt-2">
        <Clock className="w-3 h-3" aria-hidden="true" />
        <span className="text-xs font-mono">{durationStr}</span>
      </div>

      {/* Expanded detail */}
      {expanded && (
        <div className="px-4 pb-4 border-t border-border/50 pt-4">
          <SessionDetail answers={session.answers} />
        </div>
      )}
    </div>
  );
}

// ─── Empty State ───────────────────────────────────────────────────────────
function EmptyHistory() {
  return (
    <div
      className="flex flex-col items-center justify-center py-20 px-6 text-center"
      data-ocid="history-empty"
    >
      <div className="w-16 h-16 rounded-full bg-primary/10 border-2 border-primary/30 flex items-center justify-center mb-5">
        <History className="w-8 h-8 text-primary/60" aria-hidden="true" />
      </div>
      <h2 className="font-display font-bold text-foreground text-xl mb-2">
        No Quiz History Yet
      </h2>
      <p className="text-muted-foreground text-sm leading-relaxed max-w-xs mb-6">
        Complete your first quiz session to start tracking your progress toward
        the Sergeant exam.
      </p>
      <Link
        to="/"
        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-primary text-primary-foreground text-sm font-bold hover:opacity-90 active:scale-95 transition-all duration-150 shadow-md"
        data-ocid="history-cta"
      >
        <BookOpen className="w-4 h-4" aria-hidden="true" />
        Take Your First Quiz
      </Link>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────
export default function HistoryPage() {
  const { data: sessions, isLoading, isError } = useMyHistory();

  const sorted = sessions
    ? [...sessions].sort((a, b) => Number(b.startTime - a.startTime))
    : [];

  return (
    <Layout>
      <div className="flex-1 flex flex-col max-w-2xl mx-auto w-full px-4 py-6 pb-16">
        {/* Page header */}
        <div
          className="flex items-center gap-3 mb-6"
          data-ocid="history-header"
        >
          <div className="w-9 h-9 rounded-full bg-primary/10 border border-primary/40 flex items-center justify-center flex-shrink-0">
            <Shield className="w-4 h-4 text-primary" aria-hidden="true" />
          </div>
          <div>
            <h1 className="font-display font-bold text-foreground text-xl leading-tight">
              Study History
            </h1>
            <p className="text-label text-muted-foreground text-[10px]">
              NYPD SGT EXAM PREP
            </p>
          </div>

          {!isLoading && sorted.length > 0 && (
            <div className="ml-auto flex items-center gap-1.5 bg-muted/60 border border-border rounded-md px-3 py-1.5">
              <Calendar
                className="w-3.5 h-3.5 text-muted-foreground"
                aria-hidden="true"
              />
              <span className="font-mono text-xs text-muted-foreground">
                {sorted.length} session{sorted.length !== 1 ? "s" : ""}
              </span>
            </div>
          )}
        </div>

        {/* Aggregate stats bar */}
        {!isLoading &&
          sorted.length > 0 &&
          (() => {
            const totalQ = sorted.reduce(
              (s, sess) => s + Number(sess.totalAnswered),
              0,
            );
            const totalC = sorted.reduce(
              (s, sess) => s + Number(sess.totalCorrect),
              0,
            );
            const overallPct =
              totalQ > 0 ? Math.round((totalC / totalQ) * 100) : 0;
            return (
              <div
                className="mb-6 rounded-lg border border-primary/30 bg-card px-4 py-3 flex items-center gap-6"
                style={{ borderLeft: "3px solid oklch(0.52 0.24 265)" }}
                data-ocid="history-stats-bar"
              >
                <div className="flex flex-col gap-0.5">
                  <span className="text-label text-[10px] text-muted-foreground">
                    Overall Score
                  </span>
                  <span
                    className={`font-mono text-2xl font-bold leading-none ${scoreColor(overallPct)}`}
                  >
                    {overallPct}%
                  </span>
                </div>
                <div className="w-px h-8 bg-border" />
                <div className="flex flex-col gap-0.5">
                  <span className="text-label text-[10px] text-muted-foreground">
                    Questions
                  </span>
                  <span className="font-mono text-lg font-bold text-foreground leading-none">
                    {totalC}
                    <span className="text-muted-foreground font-normal text-sm">
                      /{totalQ}
                    </span>
                  </span>
                </div>
                <div className="w-px h-8 bg-border" />
                <div className="flex flex-col gap-0.5">
                  <span className="text-label text-[10px] text-muted-foreground">
                    Sessions
                  </span>
                  <span className="font-mono text-lg font-bold text-foreground leading-none">
                    {sorted.length}
                  </span>
                </div>
              </div>
            );
          })()}

        {/* Loading skeletons */}
        {isLoading && (
          <div
            className="flex flex-col gap-3"
            data-ocid="history-loading"
            aria-busy="true"
          >
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="rounded-lg border border-border bg-card p-4 animate-pulse"
              >
                <div className="flex items-center gap-4">
                  <div className="flex flex-col gap-1.5 w-20">
                    <div className="h-3.5 bg-muted rounded w-full" />
                    <div className="h-3 bg-muted rounded w-3/4" />
                  </div>
                  <div className="flex-1 flex flex-col gap-1.5">
                    <div className="h-5 bg-muted rounded w-28" />
                    <div className="h-3.5 bg-muted rounded w-16" />
                  </div>
                  <div className="flex flex-col gap-1.5 items-end">
                    <div className="h-6 bg-muted rounded w-12" />
                    <div className="h-3.5 bg-muted rounded w-10" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Error state */}
        {isError && (
          <div
            className="rounded-lg border border-destructive/30 bg-destructive/5 p-6 text-center"
            data-ocid="history-error"
          >
            <p className="font-bold text-foreground mb-1">
              Failed to load history
            </p>
            <p className="text-sm text-muted-foreground">
              Check your connection and try refreshing.
            </p>
          </div>
        )}

        {/* Empty state */}
        {!isLoading && !isError && sorted.length === 0 && <EmptyHistory />}

        {/* Session list */}
        {!isLoading && sorted.length > 0 && (
          <div className="flex flex-col gap-3" data-ocid="session-list">
            {sorted.map((session) => (
              <SessionRow key={session.id.toString()} session={session} />
            ))}
          </div>
        )}

        {/* Back to quiz link */}
        {!isLoading && (
          <div className="mt-8 flex justify-center">
            <Link
              to="/"
              className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors duration-150"
              data-ocid="back-to-quiz"
            >
              <ChevronRight className="w-4 h-4 rotate-180" aria-hidden="true" />
              Back to Quiz
            </Link>
          </div>
        )}
      </div>
    </Layout>
  );
}
