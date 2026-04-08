import Types "../types/questions";
import QuestionsLib "../lib/questions";
import List "mo:core/List";
import Map "mo:core/Map";
import Set "mo:core/Set";
import Runtime "mo:core/Runtime";

mixin (
  questions : List.List<Types.Question>,
  scores : Map.Map<Principal, Types.Score>,
  recentIds : Set.Set<Types.QuestionId>,
  recentQueue : List.List<Types.QuestionId>,
  activeSessions : Map.Map<Principal, Types.ActiveSession>,
  sessionHistory : Map.Map<Principal, [Types.SessionRecord]>,
) {
  let RECENT_WINDOW : Nat = 10;
  var nextQuestionId : Nat = questions.size();
  var nextSessionId : Nat = 0;

  /// Returns a random question, optionally filtered by difficulty and/or topic, avoiding recently shown ones
  public shared ({ caller = _ }) func getRandomQuestion(
    difficultyFilter : ?Types.Difficulty,
    topicFilter : ?Types.Topic,
  ) : async ?Types.Question {
    let result = QuestionsLib.getRandomQuestion(questions, recentIds, difficultyFilter, topicFilter);
    switch (result) {
      case null null;
      case (?q) {
        QuestionsLib.trackRecentQuestion(recentIds, recentQueue, q.id, RECENT_WINDOW);
        ?q
      };
    }
  };

  /// Returns a specific question by ID
  public query func getQuestion(id : Types.QuestionId) : async ?Types.Question {
    QuestionsLib.getQuestion(questions, id)
  };

  /// Submits an answer; updates caller score, logs to active session, and returns correctness + explanation
  public shared ({ caller }) func submitAnswer(questionId : Types.QuestionId, choiceLabel : Text) : async ?Types.AnswerResult {
    let result = QuestionsLib.submitAnswer(questions, questionId, choiceLabel);
    switch (result) {
      case null null;
      case (?r) {
        QuestionsLib.updateScore(scores, caller, r.isCorrect);
        QuestionsLib.logAnswerToSession(activeSessions, caller, questionId, choiceLabel, r.isCorrect);
        ?r
      };
    }
  };

  /// Returns the caller's running score
  public query ({ caller }) func getMyScore() : async Types.Score {
    QuestionsLib.getScore(scores, caller)
  };

  /// Returns all questions (for admin/seeding purposes)
  public query func listQuestions() : async [Types.Question] {
    QuestionsLib.listQuestions(questions)
  };

  /// Adds a question to the bank (controllers only)
  public shared ({ caller }) func addQuestion(
    text : Text,
    topic : Types.Topic,
    difficulty : Types.Difficulty,
    choices : [Types.Choice],
    correctChoiceLabel : Text,
    explanation : Text,
  ) : async Types.QuestionId {
    if (not caller.isController()) {
      Runtime.trap("Unauthorized: only controllers may add questions");
    };
    let assignedId = nextQuestionId;
    let newQuestion : Types.Question = {
      id = assignedId;
      text = text;
      topic = topic;
      difficulty = difficulty;
      choices = choices;
      correctChoiceLabel = correctChoiceLabel;
      explanation = explanation;
    };
    let _ = QuestionsLib.addQuestion(questions, assignedId, newQuestion);
    nextQuestionId += 1;
    assignedId
  };

  /// Starts a new study session with optional topic/difficulty filters; returns session ID
  public shared ({ caller }) func startSession(
    topicFilter : ?Types.Topic,
    difficultyFilter : ?Types.Difficulty,
  ) : async Nat {
    let sessionId = nextSessionId;
    let _ = QuestionsLib.startSession(activeSessions, sessionId, caller, topicFilter, difficultyFilter);
    nextSessionId += 1;
    sessionId
  };

  /// Ends an active session and stores it in history
  public shared ({ caller }) func endSession(sessionId : Nat) : async () {
    let _ = QuestionsLib.endSession(activeSessions, sessionHistory, caller, sessionId);
  };

  /// Returns the caller's session history (newest first, up to 50 sessions)
  public query ({ caller }) func getMyHistory() : async [Types.SessionRecord] {
    QuestionsLib.getMyHistory(sessionHistory, caller)
  };
};
