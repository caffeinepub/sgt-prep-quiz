import Types "types/questions";
import QuestionsLib "lib/questions";
import QuestionsApi "mixins/questions-api";
import List "mo:core/List";
import Map "mo:core/Map";
import Set "mo:core/Set";

actor {
  let questions = List.empty<Types.Question>();
  let scores = Map.empty<Principal, Types.Score>();
  let recentIds = Set.empty<Types.QuestionId>();
  let recentQueue = List.empty<Types.QuestionId>();
  let activeSessions = Map.empty<Principal, Types.ActiveSession>();
  let sessionHistory = Map.empty<Principal, [Types.SessionRecord]>();

  // Seed the question bank on first run (idempotent — only seeds when empty)
  if (questions.size() == 0) {
    let _ = QuestionsLib.seedQuestions(questions, 0);
  };

  include QuestionsApi(questions, scores, recentIds, recentQueue, activeSessions, sessionHistory);
};
