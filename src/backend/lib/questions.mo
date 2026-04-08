import Types "../types/questions";
import List "mo:core/List";
import Map "mo:core/Map";
import Set "mo:core/Set";
import Time "mo:core/Time";
import Int "mo:core/Int";

module {
  public type Question = Types.Question;
  public type QuestionId = Types.QuestionId;
  public type AnswerResult = Types.AnswerResult;
  public type Score = Types.Score;
  public type Topic = Types.Topic;
  public type Difficulty = Types.Difficulty;
  public type SessionRecord = Types.SessionRecord;
  public type SessionAnswer = Types.SessionAnswer;
  public type ActiveSession = Types.ActiveSession;

  /// Returns all questions in the bank
  public func listQuestions(questions : List.List<Question>) : [Question] {
    questions.toArray()
  };

  /// Returns a random question, optionally filtered by difficulty/topic, avoiding recently shown IDs
  public func getRandomQuestion(
    questions : List.List<Question>,
    recentIds : Set.Set<QuestionId>,
    difficultyFilter : ?Difficulty,
    topicFilter : ?Topic,
  ) : ?Question {
    let total = questions.size();
    if (total == 0) return null;

    // Apply optional filters
    let filtered = questions.filter(func(q) {
      let diffMatch = switch (difficultyFilter) {
        case null true;
        case (?d) q.difficulty == d;
      };
      let topicMatch = switch (topicFilter) {
        case null true;
        case (?t) q.topic == t;
      };
      diffMatch and topicMatch
    });

    // If no questions match the filter, return null
    if (filtered.size() == 0) return null;

    // Build candidate list: filtered questions not in recentIds
    let candidates = filtered.filter(func(q) {
      not recentIds.contains(q.id)
    });

    // If all filtered questions are recent, fall back to full filtered list
    let pool = if (candidates.size() == 0) filtered else candidates;
    let poolSize = pool.size();
    if (poolSize == 0) return null;

    // Use current time as pseudo-random seed
    let seed = Int.abs(Time.now());
    let idx = seed % poolSize;
    ?pool.at(idx)
  };

  /// Returns a question by ID
  public func getQuestion(questions : List.List<Question>, id : QuestionId) : ?Question {
    questions.find(func(q) { q.id == id })
  };

  /// Evaluates a submitted answer and returns result with explanation
  public func submitAnswer(
    questions : List.List<Question>,
    questionId : QuestionId,
    choiceLabel : Text,
  ) : ?AnswerResult {
    switch (questions.find(func(q) { q.id == questionId })) {
      case null null;
      case (?q) {
        let isCorrect = q.correctChoiceLabel == choiceLabel;
        ?{
          questionId = questionId;
          isCorrect = isCorrect;
          correctChoiceLabel = q.correctChoiceLabel;
          explanation = q.explanation;
        }
      };
    }
  };

  /// Adds a new question to the bank (admin operation), returns new nextId
  public func addQuestion(questions : List.List<Question>, nextId : Nat, question : Question) : Nat {
    let q : Question = { question with id = nextId };
    questions.add(q);
    nextId + 1
  };

  /// Records a question as recently shown (updates the recent-seen window).
  /// Maintains a sliding window by rebuilding from the queue when oversized.
  public func trackRecentQuestion(
    recentIds : Set.Set<QuestionId>,
    recentQueue : List.List<QuestionId>,
    questionId : QuestionId,
    windowSize : Nat,
  ) {
    // Only add if not already tracked (avoid duplicates)
    if (not recentIds.contains(questionId)) {
      recentIds.add(questionId);
      recentQueue.add(questionId);
    };
    // If the queue exceeds the window, evict oldest entries from the front
    if (recentQueue.size() > windowSize) {
      let excess : Int = recentQueue.size().toInt() - windowSize.toInt();
      // Keep only the most recent `windowSize` entries (tail of the list)
      let trimmed = recentQueue.sliceToArray(excess, recentQueue.size().toInt());
      recentQueue.clear();
      recentIds.clear();
      for (id in trimmed.values()) {
        recentQueue.add(id);
        recentIds.add(id);
      };
    };
  };

  /// Updates a caller's score after answering
  public func updateScore(scores : Map.Map<Principal, Score>, caller : Principal, isCorrect : Bool) {
    let current = switch (scores.get(caller)) {
      case null { { totalAnswered = 0; totalCorrect = 0 } };
      case (?s) s;
    };
    let updated : Score = {
      totalAnswered = current.totalAnswered + 1;
      totalCorrect = current.totalCorrect + (if isCorrect 1 else 0);
    };
    scores.add(caller, updated)
  };

  /// Gets a caller's running score
  public func getScore(scores : Map.Map<Principal, Score>, caller : Principal) : Score {
    switch (scores.get(caller)) {
      case null { { totalAnswered = 0; totalCorrect = 0 } };
      case (?s) s;
    }
  };

  let MAX_SESSIONS_PER_USER : Nat = 50;

  /// Starts a new session, returns the session ID
  public func startSession(
    activeSessions : Map.Map<Principal, ActiveSession>,
    nextSessionId : Nat,
    caller : Principal,
    topicFilter : ?Topic,
    difficultyFilter : ?Difficulty,
  ) : Nat {
    let session : ActiveSession = {
      id = nextSessionId;
      startTime = Time.now();
      topic = topicFilter;
      difficulty = difficultyFilter;
      var answers = [];
    };
    activeSessions.add(caller, session);
    nextSessionId
  };

  /// Ends an active session and stores it in history; returns false if no active session
  public func endSession(
    activeSessions : Map.Map<Principal, ActiveSession>,
    sessionHistory : Map.Map<Principal, [SessionRecord]>,
    caller : Principal,
    sessionId : Nat,
  ) : Bool {
    switch (activeSessions.get(caller)) {
      case null false;
      case (?active) {
        if (active.id != sessionId) return false;
        let answers = active.answers;
        let totalAnswered = answers.size();
        let totalCorrect = answers.filter(func(a : SessionAnswer) : Bool { a.correct }).size();
        let record : SessionRecord = {
          id = active.id;
          startTime = active.startTime;
          endTime = Time.now();
          topic = active.topic;
          difficulty = active.difficulty;
          totalAnswered = totalAnswered;
          totalCorrect = totalCorrect;
          answers = answers;
        };
        // Prepend to history (newest first) and cap at MAX_SESSIONS_PER_USER
        let existing = switch (sessionHistory.get(caller)) {
          case null [];
          case (?h) h;
        };
        let combined = [record].concat(existing);
        let capped = if (combined.size() > MAX_SESSIONS_PER_USER) {
          combined.sliceToArray(0, MAX_SESSIONS_PER_USER)
        } else {
          combined
        };
        sessionHistory.add(caller, capped);
        activeSessions.remove(caller);
        true
      };
    }
  };

  /// Logs an answer to the caller's active session (if one exists)
  public func logAnswerToSession(
    activeSessions : Map.Map<Principal, ActiveSession>,
    caller : Principal,
    questionId : QuestionId,
    selectedKey : Text,
    correct : Bool,
  ) {
    switch (activeSessions.get(caller)) {
      case null (); // no active session — silently skip
      case (?active) {
        let entry : SessionAnswer = { questionId; selectedKey; correct };
        active.answers := active.answers.concat([entry]);
      };
    }
  };

  /// Returns the caller's session history (newest first)
  public func getMyHistory(
    sessionHistory : Map.Map<Principal, [SessionRecord]>,
    caller : Principal,
  ) : [SessionRecord] {
    switch (sessionHistory.get(caller)) {
      case null [];
      case (?h) h;
    }
  };

  /// Seed the question bank with 45 NYPD Patrol Guide questions
  public func seedQuestions(questions : List.List<Question>, startId : Nat) : Nat {
    var id = startId;

    func addQ(
      text : Text,
      topic : Topic,
      difficulty : Difficulty,
      choiceData : [(Text, Text)],
      correctKey : Text,
      explanation : Text,
    ) {
      let choices = choiceData.map(
        func((k, t)) { { key = k; text = t } }
      );
      let q : Question = {
        id = id;
        text = text;
        topic = topic;
        difficulty = difficulty;
        choices = choices;
        correctChoiceLabel = correctKey;
        explanation = explanation;
      };
      questions.add(q);
      id += 1;
    };

    // ---- PROCEDURES (10 questions) ----
    addQ(
      "When an officer responds to a 'person unconscious' call and finds the individual unresponsive, the FIRST action should be:",
      #procedures, #easy,
      [("A", "Notify the desk officer"), ("B", "Request an ambulance via radio"), ("C", "Check for a pulse and begin CPR if absent"), ("D", "Secure the scene and wait for a supervisor")],
      "B",
      "The immediate priority is to request EMS/ambulance assistance via radio to ensure advanced medical care arrives as quickly as possible.",
    );
    addQ(
      "A patrol officer observes a fire in progress in a building. According to the Patrol Guide, the officer's FIRST action should be to:",
      #procedures, #easy,
      [("A", "Enter the building to search for victims"), ("B", "Notify the desk officer immediately"), ("C", "Request Fire Department response and notify the desk officer"), ("D", "Set up a perimeter and await the sergeant")],
      "C",
      "The first priority is life safety — request FDNY and notify the desk officer. Officers should not enter a burning structure without proper equipment.",
    );
    addQ(
      "When an officer makes a warrantless arrest, how soon must the prisoner be brought before a judge?",
      #procedures, #medium,
      [("A", "Within 12 hours"), ("B", "Without unnecessary delay, not to exceed 24 hours"), ("C", "Within 48 hours"), ("D", "Within 72 hours")],
      "B",
      "CPL requires arraignment without unnecessary delay. NYPD policy aligns with the constitutional standard, typically not exceeding 24 hours barring exigent circumstances.",
    );
    addQ(
      "According to the Patrol Guide, a Finest Message is used for which purpose?",
      #procedures, #medium,
      [("A", "To communicate personnel scheduling changes"), ("B", "To transmit emergency operational orders department-wide"), ("C", "To record civilian complaints"), ("D", "To document use-of-force incidents")],
      "B",
      "Finest Messages disseminate important emergency and operational orders quickly to all members of the service across the department.",
    );
    addQ(
      "When preparing a Complaint Report (PD 313-152), the officer should list the crime charged based on:",
      #procedures, #medium,
      [("A", "The most serious offense that can be proven beyond a reasonable doubt"), ("B", "The most serious charge supported by the facts at the time of the report"), ("C", "The charge the victim requests"), ("D", "The charge agreed upon by the officer and supervisor")],
      "B",
      "Complaint Reports should reflect the most serious offense supported by the facts available at the time of the initial report.",
    );
    addQ(
      "An officer discovers a deceased person in an apartment. The officer should FIRST:",
      #procedures, #easy,
      [("A", "Search the body for identification"), ("B", "Notify the desk officer and request a supervisor"), ("C", "Call the medical examiner directly"), ("D", "Begin a canvass of the building")],
      "B",
      "Upon discovering a deceased person, the officer must immediately notify the desk officer and request a supervisor. The scene must be preserved.",
    );
    addQ(
      "Which of the following is the correct radio signal for 'Officer Needs Assistance – Forthwith'?",
      #procedures, #easy,
      [("A", "Signal 10-13"), ("B", "Signal 10-85"), ("C", "Signal 10-99"), ("D", "Signal 10-30")],
      "A",
      "Signal 10-13 is the NYPD radio code for 'Officer Needs Assistance,' the highest priority emergency requiring immediate response by all available units.",
    );
    addQ(
      "Under Patrol Guide, what is the maximum number of hours an officer may work continuously before a mandatory rest period is required?",
      #procedures, #medium,
      [("A", "8 hours"), ("B", "12 hours"), ("C", "16 hours"), ("D", "24 hours")],
      "C",
      "Officers are generally limited to 16 consecutive hours of work before a mandatory rest period, consistent with patrol guide fatigue and fitness-for-duty provisions.",
    );
    addQ(
      "Under NYPD Patrol Guide, which form is used to document a Domestic Incident Report?",
      #procedures, #medium,
      [("A", "PD 313-152"), ("B", "PD 521-171"), ("C", "PD 377-154"), ("D", "PD 341-062")],
      "C",
      "PD 377-154 is the Domestic Incident Report (DIR) form used to document all domestic incidents whether or not a crime is committed.",
    );
    addQ(
      "When an officer uses force, the Patrol Guide requires the officer to notify the supervisor:",
      #procedures, #easy,
      [("A", "Within 24 hours"), ("B", "At the end of the tour"), ("C", "Immediately"), ("D", "Before going off duty")],
      "C",
      "Any use of force must be immediately reported to a supervisor so the supervisor can respond and document the incident properly.",
    );

    // ---- RULES OF CONDUCT (7 questions) ----
    addQ(
      "Under NYPD rules of conduct, an officer is required to report a fellow officer's misconduct. Failure to do so constitutes:",
      #rulesOfConduct, #medium,
      [("A", "A minor infraction"), ("B", "Conduct unbecoming an officer"), ("C", "Failure to supervise"), ("D", "Discourtesy")],
      "B",
      "Failing to report known misconduct by a fellow officer constitutes conduct unbecoming a member of the service, a serious disciplinary violation.",
    );
    addQ(
      "An officer who accepts a free meal from a restaurant while on duty is guilty of:",
      #rulesOfConduct, #easy,
      [("A", "Corruption"), ("B", "Accepting a gratuity"), ("C", "Conduct unbecoming an officer"), ("D", "A permissible courtesy")],
      "B",
      "Accepting gratuities, including free meals, is prohibited under NYPD rules of conduct regardless of value.",
    );
    addQ(
      "Under NYPD Patrol Guide, officers are prohibited from engaging in which of the following while off-duty?",
      #rulesOfConduct, #medium,
      [("A", "Working a second job without written authorization"), ("B", "Wearing their uniform at a political rally"), ("C", "Both A and B"), ("D", "Neither, both are permitted")],
      "C",
      "Both unauthorized secondary employment and wearing the uniform at political events are prohibited to protect the department's neutrality and reputation.",
    );
    addQ(
      "Under NYPD policy, which of the following constitutes a violation of the social media policy?",
      #rulesOfConduct, #medium,
      [("A", "Posting personal photos while off-duty"), ("B", "Posting content that disparages members of the public or fellow officers"), ("C", "Following local news accounts"), ("D", "Sharing department press releases")],
      "B",
      "Posting content that disparages members of the public, fellow officers, or the department violates the social media policy and may constitute conduct unbecoming.",
    );
    addQ(
      "An officer who is subpoenaed to testify in a civil case related to their police duties must:",
      #rulesOfConduct, #medium,
      [("A", "Retain personal legal counsel at their own expense"), ("B", "Notify their supervisor and the Legal Bureau immediately"), ("C", "Decline to testify without a direct order"), ("D", "Appear on their own time without notifying the department")],
      "B",
      "Officers subpoenaed in matters arising from their police duties must immediately notify their supervisor and the NYPD Legal Bureau.",
    );
    addQ(
      "A member of the service must report to work when ordered even if on vacation unless:",
      #rulesOfConduct, #medium,
      [("A", "The officer is outside the state"), ("B", "The officer provides a valid reason"), ("C", "The officer is certified sick or injured"), ("D", "The officer has accrued the vacation time")],
      "C",
      "Members on approved sick or injured status are exempt from recall orders; otherwise vacation does not excuse a failure to respond to an emergency recall.",
    );
    addQ(
      "Under the Patrol Guide, an officer must obtain prior written permission before:",
      #rulesOfConduct, #medium,
      [("A", "Attending a community board meeting as a civilian"), ("B", "Publishing an article that relates to police work"), ("C", "Voting in a local election"), ("D", "Joining a civic organization unrelated to policing")],
      "B",
      "Members must obtain approval before publishing any material that relates to their police duties to ensure it does not compromise department operations or policy.",
    );

    // ---- PENAL LAW (10 questions) ----
    addQ(
      "Under New York Penal Law, Robbery in the First Degree (PL 160.15) requires that the defendant:",
      #penalLaw, #hard,
      [("A", "Use force to steal property worth more than $1,000"), ("B", "Be armed with a deadly weapon or cause serious physical injury during the robbery"), ("C", "Commit the robbery in a dwelling"), ("D", "Have a prior felony conviction")],
      "B",
      "Robbery 1st Degree is elevated when the perpetrator is armed with a deadly weapon, causes serious physical injury, uses a dangerous instrument, or displays what appears to be a firearm.",
    );
    addQ(
      "Under New York Penal Law, what is the minimum mental state required for Assault in the Third Degree (PL 120.00)?",
      #penalLaw, #medium,
      [("A", "Intentionally"), ("B", "Knowingly"), ("C", "Recklessly"), ("D", "Criminal negligence")],
      "C",
      "Assault 3rd Degree can be committed recklessly (causing physical injury) or intentionally/criminally negligently (causing physical injury with a deadly weapon).",
    );
    addQ(
      "A person who knowingly possesses burglar's tools with intent to use them commits what offense under NY Penal Law?",
      #penalLaw, #medium,
      [("A", "Criminal possession of stolen property"), ("B", "Possession of Burglar's Tools (PL 140.35)"), ("C", "Criminal trespass"), ("D", "Attempted burglary")],
      "B",
      "PL 140.35 prohibits knowingly possessing tools adapted, designed, or commonly used for criminal trespass/burglary with intent to use them.",
    );
    addQ(
      "Under NY Penal Law, Grand Larceny in the Fourth Degree (PL 155.30) requires the value of stolen property to exceed:",
      #penalLaw, #medium,
      [("A", "$250"), ("B", "$500"), ("C", "$1,000"), ("D", "$3,000")],
      "C",
      "PL 155.30 — Grand Larceny 4th Degree — is charged when stolen property exceeds $1,000 in value.",
    );
    addQ(
      "Under NY Penal Law, Menacing in the Second Degree (PL 120.14) requires that the defendant:",
      #penalLaw, #medium,
      [("A", "Actually strike the victim"), ("B", "Intentionally place a person in fear of physical injury by displaying a deadly weapon"), ("C", "Make a written threat"), ("D", "Follow the victim on two or more occasions")],
      "B",
      "Menacing 2nd Degree under PL 120.14 involves intentionally placing a person in reasonable fear of serious physical injury by displaying a deadly weapon or dangerous instrument.",
    );
    addQ(
      "Criminal Possession of a Weapon in the Fourth Degree (PL 265.01) can be charged when a person possesses:",
      #penalLaw, #medium,
      [("A", "Any firearm regardless of license"), ("B", "A firearm with an obliterated serial number"), ("C", "A switchblade knife, gravity knife, or metal knuckles"), ("D", "A rifle in their home")],
      "C",
      "PL 265.01 covers possession of items including switchblades, gravity knives, pilum ballistic knives, metal knuckles, and certain other weapons.",
    );
    addQ(
      "What distinguishes Murder in the Second Degree (PL 125.25) from Manslaughter in the First Degree (PL 125.20)?",
      #penalLaw, #hard,
      [("A", "The age of the victim"), ("B", "Intent to cause death versus intent to cause serious physical injury"), ("C", "The use of a weapon"), ("D", "The prior criminal record of the defendant")],
      "B",
      "Murder 2nd requires intent to cause death; Manslaughter 1st requires intent to cause serious physical injury — not death — that results in death.",
    );
    addQ(
      "A person is guilty of Criminal Mischief in the Fourth Degree (PL 145.00) when they intentionally damage the property of another in an amount that:",
      #penalLaw, #easy,
      [("A", "Exceeds $1,000"), ("B", "Exceeds $500"), ("C", "Exceeds $250"), ("D", "Is any amount of damage")],
      "D",
      "Criminal Mischief 4th Degree covers any intentional damage to another's property; higher degrees require specific damage thresholds.",
    );
    addQ(
      "An officer who testifies falsely under oath in an official proceeding is subject to prosecution for:",
      #penalLaw, #medium,
      [("A", "Perjury in the First Degree (PL 210.15)"), ("B", "Official Misconduct (PL 195.00)"), ("C", "Tampering with Physical Evidence (PL 215.40)"), ("D", "Obstruction of Governmental Administration (PL 195.05)")],
      "A",
      "False testimony under oath in an official proceeding constitutes Perjury in the First Degree under PL 210.15.",
    );
    addQ(
      "Under NY Penal Law, Burglary in the Third Degree (PL 140.20) requires that the person:",
      #penalLaw, #medium,
      [("A", "Enter a dwelling at night"), ("B", "Knowingly enter or remain unlawfully in a building with intent to commit a crime therein"), ("C", "Use force to gain entry"), ("D", "Cause property damage exceeding $250")],
      "B",
      "PL 140.20 — Burglary 3rd Degree — requires unlawful entry or remaining in a building with intent to commit any crime inside.",
    );

    // ---- CRIMINAL PROCEDURE (10 questions) ----
    addQ(
      "Under CPL Article 140, a police officer may arrest a person without a warrant for a misdemeanor only if:",
      #criminalProcedure, #medium,
      [("A", "The officer has probable cause to believe the person committed the misdemeanor at any time"), ("B", "The misdemeanor was committed in the officer's presence"), ("C", "The officer has a sworn complaint from the victim"), ("D", "The offense occurred within the last 24 hours")],
      "B",
      "CPL 140.10 allows warrantless misdemeanor arrests only when the offense was committed or is being committed in the officer's presence.",
    );
    addQ(
      "A 'Desk Appearance Ticket' (DAT) under CPL 150.20 may be issued for which class of offense?",
      #criminalProcedure, #medium,
      [("A", "Any felony"), ("B", "Misdemeanors and violations only"), ("C", "Felonies, misdemeanors, and violations at officer's discretion"), ("D", "Only violations (non-criminal offenses)")],
      "B",
      "DATs may be issued for misdemeanors and violations; they are generally not available for felony charges.",
    );
    addQ(
      "Under Miranda v. Arizona, custodial interrogation warnings are required when:",
      #criminalProcedure, #easy,
      [("A", "A person is questioned at a crime scene"), ("B", "A person is in custody and subject to interrogation"), ("C", "A person is a witness to a crime"), ("D", "Any time police ask questions")],
      "B",
      "Miranda warnings are required only when there is both custody (freedom of movement curtailed) AND interrogation (questioning likely to elicit incriminating responses).",
    );
    addQ(
      "A search warrant must be executed within how many days of issuance under CPL Article 690?",
      #criminalProcedure, #medium,
      [("A", "5 days"), ("B", "10 days"), ("C", "15 days"), ("D", "30 days")],
      "B",
      "Under CPL 690.30, a search warrant must be executed and returned within 10 days of its issuance.",
    );
    addQ(
      "Which constitutional amendment protects against unreasonable searches and seizures?",
      #criminalProcedure, #easy,
      [("A", "First Amendment"), ("B", "Fourth Amendment"), ("C", "Fifth Amendment"), ("D", "Sixth Amendment")],
      "B",
      "The Fourth Amendment to the U.S. Constitution protects the right of people to be secure against unreasonable searches and seizures.",
    );
    addQ(
      "Under Terry v. Ohio, a police officer may briefly detain a person based on:",
      #criminalProcedure, #medium,
      [("A", "A hunch or gut feeling"), ("B", "Reasonable suspicion that criminal activity is afoot"), ("C", "Probable cause to arrest"), ("D", "A citizen complaint alone")],
      "B",
      "Terry v. Ohio established that officers may conduct a brief investigatory stop based on reasonable, articulable suspicion — not merely a hunch.",
    );
    addQ(
      "Under CPL 710.30, the People must notify the defendant of their intent to use a statement from the defendant within how many days after arraignment?",
      #criminalProcedure, #hard,
      [("A", "5 days"), ("B", "10 days"), ("C", "15 days"), ("D", "30 days")],
      "C",
      "CPL 710.30 requires the prosecution to serve notice of intent to use statements, identifications, or other evidence within 15 days of arraignment.",
    );
    addQ(
      "The 'fruit of the poisonous tree' doctrine provides that:",
      #criminalProcedure, #medium,
      [("A", "Evidence obtained legally may not be used against a co-defendant"), ("B", "Evidence derived from an illegal search or seizure is inadmissible"), ("C", "Illegally obtained evidence may be used at sentencing"), ("D", "Physical evidence is always admissible regardless of how it was obtained")],
      "B",
      "The 'fruit of the poisonous tree' doctrine extends the exclusionary rule to derivative evidence — evidence obtained as a result of an unconstitutional act.",
    );
    addQ(
      "Probable cause to arrest requires that the officer have:",
      #criminalProcedure, #easy,
      [("A", "Proof beyond a reasonable doubt"), ("B", "A reasonable belief based on articulable facts that the person committed a crime"), ("C", "A sworn witness statement"), ("D", "Video evidence of the crime")],
      "B",
      "Probable cause is a reasonable belief, based on specific articulable facts and circumstances, that a person has committed, is committing, or is about to commit a crime.",
    );
    addQ(
      "Under CPL 140.50, a police officer may stop and frisk a person when there is reasonable suspicion. The frisk is limited to:",
      #criminalProcedure, #medium,
      [("A", "A full search of the person and any containers"), ("B", "A pat-down of outer clothing for weapons only"), ("C", "A search of pockets for contraband"), ("D", "Any search the officer deems appropriate")],
      "B",
      "A Terry frisk (stop-and-frisk) is limited to a pat-down of outer clothing to check for weapons that could endanger the officer's safety.",
    );

    // ---- SUPERVISORY PRINCIPLES (8 questions) ----
    addQ(
      "A sergeant who observes an officer using excessive force must FIRST:",
      #supervisoryPrinciples, #easy,
      [("A", "File a formal complaint with the CCRB"), ("B", "Immediately intervene to stop the excessive force"), ("C", "Document the incident in the command log"), ("D", "Notify the patrol borough commander")],
      "B",
      "A supervisor has a duty to immediately intervene when observing excessive force. Failure to intervene constitutes a failure of supervisory responsibility.",
    );
    addQ(
      "When preparing a performance evaluation, a sergeant should base ratings primarily on:",
      #supervisoryPrinciples, #easy,
      [("A", "The officer's number of arrests during the rating period"), ("B", "Direct observation and documented performance over the entire rating period"), ("C", "Feedback from civilian complaints only"), ("D", "Comparison with other officers in the command")],
      "B",
      "Performance evaluations must be based on direct observation and documented performance throughout the entire rating period to ensure fairness and accuracy.",
    );
    addQ(
      "A sergeant notices that an officer has a possible substance abuse problem. The MOST appropriate initial action is to:",
      #supervisoryPrinciples, #medium,
      [("A", "Immediately seek the officer's termination"), ("B", "Document observations and refer the officer to the Employee Assistance Program (EAP)"), ("C", "Ignore the situation if the officer's performance appears unaffected"), ("D", "Confront the officer publicly at roll call")],
      "B",
      "The appropriate response is to document specific observations and refer the officer to the EAP. Early intervention protects the officer and public safety.",
    );
    addQ(
      "The primary purpose of a 'Command Discipline' (CD) is to:",
      #supervisoryPrinciples, #medium,
      [("A", "Permanently record misconduct in the officer's personnel file"), ("B", "Provide an expedited method for resolving minor disciplinary matters at the command level"), ("C", "Suspend an officer pending investigation"), ("D", "Refer the matter to the Police Commissioner for final disposition")],
      "B",
      "Command Discipline is an expedited process allowing commanding officers to resolve minor misconduct matters quickly without formal charges.",
    );
    addQ(
      "A sergeant's MOST important responsibility during a tour is to:",
      #supervisoryPrinciples, #easy,
      [("A", "Ensure all arrest paperwork is completed correctly"), ("B", "Provide active supervision, guidance, and oversight of assigned officers"), ("C", "Handle all radio runs personally"), ("D", "Maintain the command log")],
      "B",
      "The sergeant's primary function is active supervision — being present, directing officers, monitoring performance, and providing guidance throughout the tour.",
    );
    addQ(
      "When conducting a performance evaluation, a supervisor who rates all officers the same to avoid conflict is exhibiting which rating error?",
      #supervisoryPrinciples, #hard,
      [("A", "Halo effect"), ("B", "Central tendency"), ("C", "Recency bias"), ("D", "Leniency error")],
      "B",
      "Central tendency is the rating error where a supervisor rates everyone in the middle to avoid confrontation, rather than accurately distinguishing performance levels.",
    );
    addQ(
      "A sergeant is responsible for the acts of omission and commission of officers under their command. This principle is known as:",
      #supervisoryPrinciples, #medium,
      [("A", "Command responsibility"), ("B", "Chain of command"), ("C", "Unity of command"), ("D", "Span of control")],
      "A",
      "Command responsibility holds supervisors accountable for the actions and failures of their subordinates when the supervisor knew or should have known of the misconduct.",
    );
    addQ(
      "Under NYPD supervisory policy, a sergeant must personally respond to which of the following?",
      #supervisoryPrinciples, #medium,
      [("A", "Every noise complaint"), ("B", "All arrests, use of force incidents, and serious crimes"), ("C", "Traffic accidents with no injury"), ("D", "All 311 service requests")],
      "B",
      "Supervisors are required to respond to all arrests, use of force incidents, and serious crimes to ensure proper oversight and documentation.",
    );

    id
  };
};
