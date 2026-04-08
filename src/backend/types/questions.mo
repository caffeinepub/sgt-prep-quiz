import Common "common";

module {
  public type QuestionId = Common.QuestionId;
  public type Timestamp = Common.Timestamp;

  public type Difficulty = {
    #easy;
    #medium;
    #hard;
  };

  public type Topic = {
    #procedures;
    #rulesOfConduct;
    #penalLaw;
    #criminalProcedure;
    #supervisoryPrinciples;
    #administrativeGuide;
    #other : Text;
  };

  public type Choice = {
    key : Text;  // "A", "B", "C", "D"
    text : Text;
  };

  public type Question = {
    id : QuestionId;
    text : Text;
    topic : Topic;
    difficulty : Difficulty;
    choices : [Choice];
    correctChoiceLabel : Text;
    explanation : Text;
  };

  public type AnswerResult = {
    questionId : QuestionId;
    isCorrect : Bool;
    correctChoiceLabel : Text;
    explanation : Text;
  };

  public type Score = {
    totalAnswered : Nat;
    totalCorrect : Nat;
  };

  public type SessionAnswer = {
    questionId : QuestionId;
    selectedKey : Text;
    correct : Bool;
  };

  public type SessionRecord = {
    id : Nat;
    startTime : Timestamp;
    endTime : Timestamp;
    topic : ?Topic;
    difficulty : ?Difficulty;
    totalAnswered : Nat;
    totalCorrect : Nat;
    answers : [SessionAnswer];
  };

  // Internal mutable session used while a session is open
  public type ActiveSession = {
    id : Nat;
    startTime : Timestamp;
    topic : ?Topic;
    difficulty : ?Difficulty;
    var answers : [SessionAnswer];
  };
};
