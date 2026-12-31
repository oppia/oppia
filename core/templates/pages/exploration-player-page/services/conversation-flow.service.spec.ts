it('should submit answer and reset current answer state', fakeAsync(() => {
  spyOn(displayedCard, 'updateCurrentAnswer');
  conversationFlowService.displayedCard = displayedCard;
  conversationFlowService.answerIsBeingProcessed = true;

  conversationFlowService.submitAnswer('', mockInteractionRulesService);

  expect(displayedCard.updateCurrentAnswer).toHaveBeenCalledWith(null);
  conversationFlowService.answerIsBeingProcessed = false;
  spyOn(explorationEngineService, 'getLanguageCode').and.returnValue('en');
  spyOn(
    playerPositionService,
    'isCurrentCardAtEndOfTranscript'
  ).and.returnValue(true);
  let explorationModeSpy = spyOn(
    explorationModeService,
    'isPresentingIsolatedQuestions'
  );
  explorationModeSpy.and.returnValue(false);
  spyOn(pageContextService, 'isInExplorationEditorPage').and.returnValue(false);
  spyOn(fatigueDetectionService, 'recordSubmissionTimestamp');
  spyOn(fatigueDetectionService, 'isSubmittingTooFast').and.returnValues(
    true,
    false
  );
  spyOn(fatigueDetectionService, 'displayTakeBreakMessage');
  let lastCardInteraction = Interaction.createFromBackendDict({
    id: 'TextInput',
    answer_groups: [],
    default_outcome: {
      missing_prerequisite_skill_id: null,
      refresher_exploration_id: null,
      labelled_as_correct: false,
      feedback: {
        content_id: 'default_outcome',
        html: 'Wrong answer',
      },
      param_changes: [],
      dest_if_really_stuck: null,
      dest: 'Start',
    },
    confirmed_unclassified_answers: [],
    customization_args: {
      rows: {
        value: true,
      },
      placeholder: {
        value: 1,
      },
    },
    hints: [],
    solution: null,
  });
  let lastCard = StateCard.createNewCard(
    'Card 1',
    'Content html',
    'Interaction text',
    lastCardInteraction,
    'content_id'
  );
  spyOn(playerTranscriptService, 'getLastCard').and.returnValue(lastCard);
  spyOn(conversationFlowService.onOppiaFeedbackAvailable, 'emit');
  spyOn(conversationFlowService, 'showPendingCard');
  conversationFlowService.submitAnswer('', mockInteractionRulesService);

  spyOn(explorationModeService, 'isInQuestionMode').and.returnValues(
    false,
    false,
    false,
    true
  );
  spyOn(learnerAnswerInfoService, 'initLearnerAnswerInfoService');
  spyOn(explorationEngineService, 'getState');
  spyOn(numberAttemptsService, 'submitAttempt');
  spyOn(playerTranscriptService, 'addNewInput');
  spyOn(
    learnerAnswerInfoService,
    'getCanAskLearnerForAnswerInfo'
  ).and.returnValues(true, false);
  spyOn(playerTranscriptService, 'addNewResponse');
  spyOn(learnerAnswerInfoService, 'getSolicitAnswerDetailsQuestion');
  spyOn(playerPositionService.onHelpCardAvailable, 'emit');
  spyOn(playerPositionService, 'setDisplayedCardIndex');

  conversationFlowService.submitAnswer('', mockInteractionRulesService);
  tick(200);

  spyOn(playerPositionService, 'recordAnswerSubmission');
  spyOn(currentEngineService, 'getCurrentEngineService').and.returnValue(
    explorationEngineService
  );

  let callback = (
    answer: string,
    interactionRulesService: InteractionRulesService,
    successCallback: (
      nextCard: StateCard,
      refreshInteraction: boolean,
      feedbackHtml: string,
      refresherExplorationId: string | null,
      missingPrerequisiteSkillId: string,
      remainOnCurrentCard: boolean,
      taggedSkillMisconceptionId: string,
      wasOldStateInitial: boolean,
      isFirstHit: boolean,
      isFinalQuestion: boolean,
      nextCardIfReallyStuck: StateCard | null,
      focusLabel: string
    ) => void
  ) => {
    let stateCard = new StateCard(
      '',
      '',
      '',
      createInteraction('EndExploration'),
      [],
      ''
    );
    successCallback(
      stateCard,
      true,
      'feedback',
      'refresherId',
      '',
      false,
      '',
      true,
      false,
      true,
      null,
      ''
    );
    successCallback(
      stateCard,
      true,
      '',
      'refresherId',
      '',
      false,
      '',
      true,
      false,
      true,
      null,
      ''
    );
    successCallback(
      stateCard,
      true,
      'feedback',
      'refresherId',
      '',
      false,
      '',
      true,
      false,
      false,
      null,
      ''
    );
    successCallback(
      stateCard,
      true,
      '',
      'refresherId',
      '',
      false,
      '',
      true,
      false,
      false,
      null,
      ''
    );
    successCallback(
      stateCard,
      true,
      'feedback',
      '',
      'skill_id',
      true,
      '',
      true,
      false,
      false,
      null,
      ''
    );
    explorationModeSpy.and.returnValue(true);
    conversationFlowService.displayedCard = createCard('', 'TextInput');
    spyOn(
      explorationModeService,
      'isInDiagnosticTestPlayerMode'
    ).and.returnValue(true);
    successCallback(
      stateCard,
      true,
      'feedback',
      '',
      'skill_id',
      true,
      '',
      true,
      false,
      false,
      null,
      ''
    );
    conversationFlowService.displayedCard = createCard('', 'ImageClickInput');
    explorationModeSpy.and.returnValue(false);
    successCallback(
      stateCard,
      true,
      'feedback',
      'refresherId',
      'skill_id',
      true,
      '',
      true,
      false,
      false,
      null,
      ''
    );
    return false;
  };
  spyOn(answerClassificationService, 'isAnswerOnlyMisspelled').and.returnValue(
    true
  );
  spyOn(explorationEngineService, 'submitAnswer').and.callFake(callback);
  spyOn(playerPositionService, 'getCurrentStateName').and.returnValue(
    'oldState'
  );
  spyOn(statsReportingService, 'recordStateTransition');
  spyOn(learnerParamsService, 'getAllParams');
  spyOn(statsReportingService, 'recordStateCompleted');
  spyOn(statsReportingService, 'recordExplorationActuallyStarted');
  spyOn(explorationModeService, 'isInQuestionPlayerMode').and.returnValue(true);
  spyOn(conversationFlowService, 'showUpcomingCard');
  spyOn(fatigueDetectionService, 'reset');
  spyOn(numberAttemptsService, 'reset');
  spyOn(questionPlayerEngineService, 'recordAnswerSubmitted');
  spyOn(questionPlayerEngineService, 'getCurrentQuestion');
  spyOn(playerTranscriptService, 'updateLatestInteractionHtml');
  spyOn(conceptCardBackendApiService, 'loadConceptCardsAsync').and.returnValue(
    Promise.resolve([
      new ConceptCard(
        new SubtitledHtml('', ''),
        RecordedVoiceovers.createEmpty()
      ),
    ])
  );

  spyOn(
    explorationSummaryBackendApiService,
    'loadPublicExplorationSummariesAsync'
  ).and.returnValue(
    Promise.resolve({
      summaries: [{} as ExplorationSummaryDict],
    })
  );
  let resolveRecording!: () => void;
  const recordingPromise = new Promise<void>(resolve => {
    resolveRecording = resolve;
  });
  let callbackCount = 0;
  let settledCount = 0;
  spyOn(
    refresherExplorationConfirmationModalService,
    'displayRedirectConfirmationModal'
  ).and.callFake((_id: string, callback: () => Promise<void>) => {
    callbackCount++;
    callback().then(() => {
      settledCount++;
    });
  });
  spyOn(statsReportingService, 'recordLeaveForRefresherExp').and.returnValue(
    recordingPromise
  );
  spyOn(playerTranscriptService, 'hasEncounteredStateBefore').and.returnValue(
    true
  );
  spyOn(explorationEngineService, 'recordNewCardAdded');
  conversationFlowService.explorationActuallyStarted = false;

  conversationFlowService.submitAnswer('', mockInteractionRulesService);
  tick(2000);

  expect(statsReportingService.recordLeaveForRefresherExp).toHaveBeenCalledWith(
    'oldState',
    'refresherId'
  );

  // The callbacks must stay pending until the event has been recorded.
  expect(callbackCount).toBeGreaterThan(0);
  expect(settledCount).toBe(0);

  resolveRecording();
  flushMicrotasks();
  expect(settledCount).toBe(callbackCount);
}));
