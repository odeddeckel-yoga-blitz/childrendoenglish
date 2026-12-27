const translations = {
  he: null, // lazy-loaded
  en: {
    // Menu (existing)
    appName: 'Children Do English',
    tagline: 'Build your vocabulary!',
    words: 'words',
    dayStreak: 'day streak!',
    learnWords: 'Learn Words',
    learnWordsDesc: 'Browse and study vocabulary',
    flashcards: 'Flashcards',
    flashcardsDesc: 'Swipe to review words',
    playQuiz: 'Play Quiz',
    playQuizDesc: 'Test your vocabulary',
    startHere: 'Start here!',
    menuMoreFeatures: 'More features unlock after your first quiz!',
    modeRecommended: 'Try this one!',
    masteryTitle: 'Your word map',
    masteryMastered: 'know them',
    masteryLearning: 'getting there',
    masteryNew: 'not yet',
    listenMatchQuizHint: 'Hear it and read it',
    wordQuizHint: 'Read it',
    imageQuizHint: 'See the picture',
    audioQuizHint: 'Hear it',
    letterPath: 'Letter by Letter',
    letterPathDesc: 'Practice words one letter at a time',
    letterPathHint: 'Pick a letter to practice its words',
    playFirstQuiz: 'Play Your First Quiz!',
    myWordList: 'My Word List',
    myWordListDesc: 'Practice custom words',
    progress: 'Progress',
    badges: 'Badges',
    earned: 'earned',
    quizzes: 'Quizzes',
    learned: 'Learned',
    mastered: 'Mastered',
    privacyPolicy: 'Privacy Policy',
    termsOfService: 'Terms of Service',
    chooseLevel: 'Choose Level',
    chooseMode: 'Choose Mode',
    backToMenu: 'Back to menu',
    skipThisWord: 'Skip this word',
    playAgain: 'Play Again',
    backToMenuBtn: 'Back to Menu',
    question: 'Question',
    quizRetry: 'One more try',
    of: 'of',

    // Menu extras (install banner, dark mode, streak)
    installApp: 'Install App',
    installDesc: 'Add to your home screen for quick access',
    installIOS: 'Tap Share then "Add to Home Screen"',
    install: 'Install',
    lightMode: 'Light mode',
    darkModeLabel: 'Dark mode',
    dismissInstall: 'Dismiss install prompt',

    // Level/Mode
    beginner: 'Beginner',
    intermediate: 'Intermediate',
    advanced: 'Advanced',
    imageQuiz: 'Image Quiz',
    imageQuizDesc: 'See an image, pick the right word',
    wordQuiz: 'Word Quiz',
    wordQuizDesc: 'See a word, pick the right image',
    audioQuiz: 'Listen & Pick',
    audioQuizDesc: 'Hear a word, pick the right image',
    unlockHint: 'Score 7/10 on {{level}} to unlock',
    wordsCount: '{{count}} words',
    bestScore: 'Best: {{score}}/10',
    levelLabel: '{{level}} level',

    // Quiz UI
    endQuiz: 'End quiz?',
    progressSaved: 'Your progress will be saved.',
    continue: 'Continue',
    endQuizBtn: 'End Quiz',
    whatIsThis: 'What is this?',
    hearAgain: 'Tap to hear again',
    audioUnavailable: 'Audio not available on this device. Showing words instead.',
    quitQuiz: 'Quit quiz',
    muteSound: 'Mute sound',
    enableSound: 'Enable sound',
    pronounceWord: 'Pronounce word',

    // Results
    amazing: 'Amazing!',
    greatJob: 'Great job!',
    goodEffort: 'Good effort!',
    keepPracticing: 'Keep practicing!',
    badgesEarned: 'Badges Earned',
    review: 'Review',
    share: 'Share',
    changeMode: 'Change Mode',
    youPicked: 'You picked: {{word}}',

    // Learn Mode
    gridView: 'Grid view',
    detailView: 'Detail view',
    searchPlaceholder: 'Search words...',
    searchLabel: 'Search words',
    all: 'All',
    noWordsFound: 'No words found',
    previousWord: 'Previous word',
    nextWord: 'Next word',
    backToList: 'Back to list',

    // Flashcards
    tapToFlip: 'Tap to flip',
    showWord: 'Show the word',
    stillLearning: 'Still Learning',
    knowIt: 'Know It',
    swipeHint: 'Swipe right = Know it, Swipe left = Still learning',
    sessionComplete: 'Session Complete!',
    noCardsToReview: 'No cards to review!',
    flipToFront: 'Flip card to front',
    flipToBack: 'Flip card to see answer',
    flashcardProgress: 'Flashcard progress',

    // Badges
    badgesTitle: 'Badges',
    earnedBadge: 'Earned!',

    // Progress
    dayStreakLabel: 'Day Streak',
    bestStreak: 'Best: {{count}}',
    wordsSeen: 'Words Seen',
    ofTotal: 'of {{count}}',
    accuracy: 'Accuracy',
    vocabularyMastery: 'Vocabulary Mastery',
    recentQuizzes: 'Recent Quizzes',
    skip: 'Skip',

    // Personal List
    enterWords: 'Enter or paste your word list (one word per line or comma-separated):',
    findWords: 'Find Words',
    foundWords: 'Found {{count}} word',
    foundWordsPlural: 'Found {{count}} words',
    notInWordBank: 'Not in word bank yet',
    needMinWords: 'Need at least 4 matching words to start a quiz.',
    noWordsInBank: 'None of those words are in our word bank. Try words like: cat, dog, apple, house, car.',
    clearAll: 'Clear all',
    imageQuizCount: 'Image Quiz ({{count}} words)',
    linkCopied: 'Link copied',
    shareImageQuiz: 'Share image quiz',
    shareWordQuiz: 'Share word quiz',
    shareWordList: 'Share word list',
    learnTheseWords: 'Learn These Words',
    flashcardTheseWords: 'Flashcard These Words',

    // Loading
    loading: 'Loading',
    preparingQuiz: 'Preparing your quiz...',
    takingLonger: 'Taking longer than expected. Check your connection.',
    retry: 'Retry',
    photosFailed: 'The pictures did not load. Check your internet connection and try again.',
    loadingQuiz: 'Loading quiz',

    // Multi-player
    whoIsPlaying: "Who's playing?",
    switchPlayer: 'Switch Player',
    managePlayers: 'Manage Players',
    addPlayer: 'Add Player',
    createPlayer: 'Create Player',
    playerName: 'Player Name',
    playerNamePlaceholder: 'Type a name',
    playerNamePrivacy: "A nickname or first name is fine. Don't use your full name.",
    chooseAvatar: 'Choose Avatar',
    deletePlayer: 'Delete Player',
    deleteConfirm: 'Delete {{name}}? All progress will be lost.',
    resetProgress: 'Reset Progress',
    resetConfirm: 'Reset all progress for {{name}}?',
    playingAs: 'Playing as {{name}}',
    canYouRead: 'Can you read English words?',
    iCanRead: 'I can read!',
    notYet: 'Not yet',
    parentCanChange: 'A parent can change this later',
    canReadLabel: 'Can read English words',
    canReadHint: 'Turn off for pre-readers to enable Listen & Match mode',
    listenMatchQuiz: 'Listen & Match',
    listenMatchQuizDesc: 'Hear & see a word, pick the right image',
    tapToHear: 'Tap to hear again',
    tapToHearWord: 'Tap to hear the word',

    // Learn Mode empty state
    tryDifferentSearch: 'Try a different search or category',

    // Onboarding i18n
    chooseLanguage: 'What language do you speak?',
    welcomeTitle: 'Welcome!',
    welcomeWithName: 'Welcome, {{name}}!',
    welcomeDesc: 'Learn new English words through fun quizzes and flashcards.',
    seeAndLearn: 'See & Learn',
    seeAndLearnDesc: 'Match words with pictures, hear how they sound, and track your progress.',
    tryItOut: 'Try it out!',
    whatWordMatches: 'What word matches this picture?',
    demoCorrect: 'Great job!',
    demoWrong: "Not quite — it's <strong>{{word}}</strong>! You'll get the hang of it.",
    demoWrongPrefix: "Not quite — it's",
    demoWrongSuffix: "! You'll get the hang of it.",

    // Parent email
    skipStep: 'Skip this step',

    // Data export/import
    exportData: 'Export Data',
    importData: 'Import Data',

    // Learning path
    learningPath: 'Learning Path',
    learningPathDesc: 'Follow themed lessons step by step',
    lessonProgress: '{{done}} / {{total}} mastered',

    // Parent dashboard
    parentDashboard: 'Parent Dashboard',
    parentDashboardDesc: 'View learning reports',

    // Share text
    shareText: 'I scored {{score}}/{{total}} on Children Do English!',
    shareTextPerfect: 'I scored {{score}}/{{total}} on Children Do English! Perfect score!',
    shareQuizTitle: 'English Quiz',


    // Notifications
    enableReminders: 'Enable streak reminders',
    disableReminders: 'Disable streak reminders',

    // Error boundary
    errorTitle: 'Something went wrong',
    errorGeneric: 'An unexpected error occurred',

    // Quiz feedback (useQuizState)
    feedbackCorrect: 'Correct! The answer is {{word}}.',
    feedbackWrong: 'Wrong. The correct answer is {{word}}.',
    feedbackSkipped: 'Skipped. The answer is {{word}}.',

    // Notifications text
    streakReminderTitle: 'Keep your streak going!',
    streakReminderBody: 'You have a {{count}}-day streak. Play today to keep it!',

    // Data import/export messages
    importSuccess: 'Data imported successfully!',
    importInvalidJson: 'Invalid JSON file',
    importInvalidFormat: 'Invalid data format',
    importInvalidRegistry: 'Invalid player registry',

    // Accessibility
    correct: 'Correct',
    wrong: 'Wrong',

    // Delete data
    deleteAllData: 'Delete All Data',
    deleteAllConfirm: 'Delete all players and progress? This cannot be undone.',
    cancel: 'Cancel',

    // Language switcher
    language: 'Language',

    // Trust signals
    methodologyTitle: 'Built for learning',
    methodologyDesc: 'Spaced repetition, image-word matching, and multi-modal practice help kids build lasting vocabulary.',

    // Testimonials

    // Edit player
    editPlayer: 'Edit player',

    // Privacy policy
    privacyTitle: 'Privacy Policy',
    privacyUpdated: "Last updated: December 22, 2026",
    privacyDataTitle: 'What data we collect',
    privacyDataDesc: "There are no accounts and no sign-up. To keep siblings' progress apart on one device you can type a player name (optional for the first player). The name stays in this browser's local storage and is never sent to us. We do not ask for an email address or any other contact details.",
    privacyCookieTitle: 'Cookies & tracking',
    privacyCookieDesc: "We set no cookies and show no ads. To understand how the site is used we count page visits with Vercel Web Analytics, which is cookieless and stores no identifier on your device. Our own counter also keeps daily totals: which kind of page was opened, how the visit arrived (for example from a search engine, an AI assistant named by the site that sent the visit, or a QR code) and the interface language, plus learning totals such as how many answers for each word were right or wrong and how often a quiz or game was started or finished. They also count whether a day's visit is new or returning (worked out on the device from the date of its last visit, the only date this count uses), which game or activity a child moved on to next, which buttons inside a game were tapped, which links and buttons on our own pages were shown or tapped, whether a page was printed or stayed open for 15 seconds, whether a page hit a script error, and, on one phone visit in four, whether the page loaded fast, OK or slow. We count how many browsers come back, never which: the first time a browser returns, it sends only a rough bucket (the next day, within a week, or within a month), and a small marker on the device, with no date and no code in it, is removed on that visit. These totals use no cookie, no identifier and no IP address, and say nothing about who played.",
    privacyStorageTitle: 'What is stored on your device',
    privacyStorageDesc: "Player names, all learning progress (scores, word progress, streak, badges) and settings (sound, dark mode, slow audio, language) are saved only in your browser's local storage and are not sent to us. So are the grade you choose on the home page and the list of games played on this device with their last time, which the home page uses to offer them again (\"Not you? Start fresh\" clears both). We also save the date of your last visit so we can count return visits: only a rough bucket (for example \"came back within a week\") is counted, never the date itself. If you switch on reminders, your browser shows them itself; nothing is registered with a server. Sometimes we compare two versions of a feature: a random number saved in your browser picks which one you see. The number itself is never sent, only which version (0 or 1) our totals belong to.",
    privacyBattleTitle: "Class Battle",
    privacyBattleDesc: "In Class Battle, students join with a room code and pick a nickname from a ready-made list; nobody types a name. A room stores only those nicknames, the scores and answer counts, the word category and the times. The room expires 30 minutes after it is created, or 10 minutes after the game ends if that is later, and is deleted soon after that. To stop abuse, creating a room also saves a scrambled (hashed) form of the creator's network address. We use it for up to 10 minutes and delete it soon after. It is kept apart from the room, with no name, and the address itself is never saved.",
    privacyThirdPartyTitle: 'Third-party services',
    privacyThirdPartyDesc: "Vercel Web Analytics (cookieless, no identifiers) counts page visits. If something breaks, an error report (what went wrong, the page, the browser type, its language and time-zone settings, and the steps just before the error) goes to Sentry so we can fix it (see sentry.io/privacy); there is no session recording. Word audio is a sound file from our own site or, if that fails, your device's built-in speech voice. We load no advertising or tracking scripts.",
    privacyChildrenTitle: 'Children\'s privacy',
    privacyChildrenDesc: "This app is designed for children ages 6-12. We collect no personal information from children: progress stays on the device, Class Battle nicknames come from a fixed list, and our totals are anonymous.",
    privacyDeleteTitle: 'Deleting your data',
    privacyDeleteDesc: "To delete everything saved on this device, use Manage Players → \"Delete All Data\" (it removes every player, all progress and all settings). The random test numbers described above stay; to remove them too, clear this site's data in your browser settings. A Class Battle room is deleted by itself soon after it expires. For anything else, email info@childrendoenglish.com.",
    privacyContactTitle: 'Contact',
    privacyContactDesc: 'Children Do English is made by Oded Deckelbaum. If you have questions about this privacy policy or the app, email',
    privacyRightsTitle: "Your rights (GDPR and COPPA)",
    privacyRightsDevice: "Everything the app keeps about a child is on your own device, so you can check it and delete it yourself. Player names, progress, settings and the date of the last visit are in this browser's local storage. While a tab is open, it also notes how the visit arrived and which games were opened, so each is counted only once; that note is cleared when the tab closes. Manage Players → \"Delete All Data\" removes all of this. Clearing this site's data in your browser settings also removes the random test numbers.",
    privacyRightsCounts: "Our usage counts are anonymous daily totals with no cookie, no identifier and no IP address. They cannot be linked to a person, so they hold nothing about your child to look up or delete.",
    privacyRightsErrors: "Error reports go to Sentry only when something breaks. They are about the error, not the person: what went wrong, the page, the browser type, its language and time-zone settings, and the steps just before it. Saved player names are removed before a report is sent, and there is no session recording.",
    privacyRightsWho: "Children Do English is run by Oded Deckelbaum, and the site is hosted by Vercel. For any request about your data, or any question about privacy, email info@childrendoenglish.com. If you live in the EU or the UK, you can also complain to your local data protection authority.",
    privacyRightsBasis: "Legal basis (GDPR): the anonymous daily counts and the error reports rest on our legitimate interest in keeping a free children's app working and improving it (Article 6(1)(f)). The few items kept in your browser (progress, settings, the date of the last visit, the random test numbers and the tab note) serve only your own use and that counting. Nothing in them is sent to us as personal data, and no cookies are set, so there is no consent banner.",
    privacyRightsProcessors: "Who handles data for us: Vercel hosts the site. Neon, a database provider, stores the anonymous daily totals, the Class Battle rooms and, for a short time, the scrambled address of whoever created a room. Sentry receives error reports and keeps them in Germany (EU). These services process data only to provide the service to us. Anonymous totals and Class Battle rooms are not personal data about a child.",
    privacyRightsRetention: "How long we keep data: anonymous daily totals are kept without an end date, because they cannot be linked to a person. Error reports in Sentry are deleted after 90 days. A Class Battle room is deleted soon after it expires, and the scrambled address soon after its 10 minutes are up. Everything on your device stays there until you delete it.",
    termsTitle: 'Terms of Service',
    termsUpdated: "Last updated: November 18, 2026",
    termsAcceptTitle: 'Acceptance of Terms',
    termsAcceptDesc: 'By using Children Do English, you agree to these terms. If you do not agree, please do not use the app.',
    termsUseTitle: 'Use of the App',
    termsUseDesc: 'Children Do English is a free educational app for learning English vocabulary. It is intended for children ages 6-12 with parental supervision. You may use the app for personal, non-commercial educational purposes.',
    termsContentTitle: 'Content & Intellectual Property',
    termsContentDesc: "Children Do English's own text, games and app may not be copied, redistributed or sold. Some photos belong to other photographers and are used under their licences; each one is credited on the Image credits page (childrendoenglish.com/image-credits/).",
    termsDisclaimerTitle: 'Disclaimer',
    termsDisclaimerDesc: 'The app is provided "as is" without warranties. We do not guarantee uninterrupted access or error-free operation. Children Do English is not a substitute for formal education.',
    termsChangesTitle: 'Changes to Terms',
    termsChangesDesc: 'We may update these terms at any time. Continued use of the app after changes constitutes acceptance of the new terms.',
    termsContactTitle: 'Contact',
    termsContactDesc: 'For questions about these terms, contact us at',

    // Category names
    cat_animals: 'Animals',
    cat_food: 'Food',
    cat_home: 'Home',
    cat_transport: 'Transport',
    cat_nature: 'Nature',
    cat_colors: 'Colors',
    cat_numbers: 'Numbers',
    cat_clothing: 'Clothing',
    cat_school: 'School',
    cat_sports: 'Sports',

    cat_feelings: 'Feelings',
    cat_everyday: 'Everyday',
    cat_toys: 'Toys',

    // Quiz modes
    mode_image: 'Image Quiz',
    mode_word: 'Word Quiz',
    mode_audio: 'Listen & Pick',
    mode_listen: 'Listen & Match',

    // Aria labels
    skipOnboarding: 'Skip onboarding',
    mainMenuLabel: 'Main menu',
    languageListLabel: 'Choose language',
    closeLabel: 'Close',
    dismissLabel: 'No, thanks',
    previousStep: 'Previous step',
    nextStep: 'Next step',
    quizProgress: 'Quiz progress',
    selectAvatarLabel: 'Select {{avatar}} avatar',
    noPlayersFound: 'No players found',
    parentDashboardHint: 'Known letters, reading mode, reports & reminders',
    parentAdjustments: 'Adjustments',
    knownLettersShort: 'Limit games to letters your child has learned',
    knownLettersActive: 'Letters: {{letters}}',
    knownLettersTitle: 'Letters we know',
    knownLettersDesc: 'Pick the letters your child has learned at school — quizzes, flashcards and Lightning will only use words starting with them.',
    knownLettersAll: 'All letters',
    knownLettersCount: '{{count}} words available',

    // Badge names
    badge_first_word: 'First Word',
    badge_first_word_desc: 'Complete your first quiz',
    badge_word_explorer: 'Word Explorer',
    badge_word_explorer_desc: 'Learn 20 different words',
    badge_perfect_quiz: 'Perfect Score',
    badge_perfect_quiz_desc: 'Get 10/10 on any quiz',
    badge_bookworm: 'Bookworm',
    badge_bookworm_desc: 'Complete 10 quizzes', // persona-ok: a rule, not a catalogue count
    badge_vocab_champion: 'Vocab Champion',
    badge_vocab_champion_desc: 'Master 50 words', // persona-ok: a rule, not a catalogue count
    badge_week_warrior: 'Week Warrior',
    badge_week_warrior_desc: 'Practice 7 days in a row',
    badge_polyglot: 'Polyglot',
    badge_polyglot_desc: 'Learn 100 different words',

    // Loading fallback (SuspenseFallback)
    loadingRetry: 'Taking too long? Tap to reload',

    // Update prompt
    updateAvailable: 'New update available!',
    updateBtn: 'Update',

    // Onboarding demo
    mysteryWord: 'Mystery word',
    demoDog: 'Dog',
    demoCat: 'Cat',
    demoFish: 'Fish',
    demoBird: 'Bird',

    // Personal word list placeholder
    wordListPlaceholder: 'cat, dog, apple, tree...',

    // Offline indicator
    offlineMessage: 'You are offline. Some features may not work.',

    // Storage full warning
    storageFull: 'Storage is full. Your progress may not be saved. Try clearing old browser data.',

    // COPPA compliance
    privacyCoppaTitle: "Children under 13 (COPPA)",
    privacyCoppaDesc: "We do not collect personal information from children under 13. There are no accounts, nothing personal is sent to us, and learning progress stays on the device. Only anonymous totals with no identifier are sent. Sentry error reports carry technical details only, with no names and no user content.",

    // Daily Review
    dailyReview: 'Daily Review',
    dailyReviewDesc: 'Review words you\'ve learned',
    today: 'Today',
    todayDesc: '5 minutes · {{count}} words picked for you',
    classWeek: 'This week in class',
    classWeekDesc: 'Words, audio and practice',
    todayDone: 'Done for today!',
    todayComeBack: 'Come back tomorrow for your next words.',
    todayPicture: 'Which word is this?',
    todayHear: 'Listen and tap the picture',
    todaySpell: 'Listen and spell it',
    todayTryAgain: 'Almost — try again!',
    todayUndo: 'Undo',
    pickPicture: 'Pick this picture',
    wordsDue: '{{count}} words due',
    allCaughtUp: 'All caught up!',
    reviewComplete: 'Review Complete!',
    wordsReviewed: 'Words reviewed',

    // Landing page
    landingHeroTitle: 'English Vocabulary for Kids — Free & Fun',
    landingHeroDesc: 'Free vocabulary app for kids ages 6-12. No ads, no signup.',
    getStarted: "Let's Get Started",
    welcomeBack: 'Welcome back, {{name}}!',
    continueBtn: 'Continue',

    // Features
    featureLearnTitle: 'Learn Words',
    featureLearnDesc: 'Browse {{n}}+ words with images, audio & translations',
    featureFlashcardsTitle: 'Flashcards',
    featureFlashcardsDesc: 'Swipe through cards with spaced repetition',
    featureQuizTitle: 'Fun Quizzes',
    featureQuizDesc: 'Image, word, audio & listen-match modes',
    featureProgressTitle: 'Track Progress',
    featureProgressDesc: 'Earn badges, keep streaks, see your growth',

    // How it works
    landingStart: 'Start',
    landingOrPickLang: 'or pick the language of the instructions:',
    landingNoSetup: 'Or play a 1-minute word game first (no setup)',
    howItWorksTitle: 'How It Works',
    howStep1Title: 'Tap Start',
    howStep1Desc: 'Pick a name (or skip it) and the first word set opens',
    howStep2Title: 'Practice',
    howStep2Desc: 'Flashcards, then listening and picture quizzes, in short steps',
    howStep3Title: 'Master Words',
    howStep3Desc: 'Track your progress and earn badges as you improve',

    // FAQ
    faqTitle: 'Frequently Asked Questions',
    faq1Q: 'What age is this designed for?',
    faq1A: 'Children Do English is designed for kids ages 6-12 learning English vocabulary.',
    faq2Q: 'Is it really free?',
    faq2A: 'Yes! Completely free with no ads, no in-app purchases, and no account required.',
    faq3Q: 'Does it work offline?',
    faq3A: 'Partly. After your first visit the app opens without internet, and you can practice words you already played on this device. New pictures and sounds, and most other pages, need a connection.',
    faq4Q: 'Is there Hebrew support?',
    faq4A: 'Yes! Full Hebrew interface and translations for every word.',
    faq5Q: 'How many words does it include?',
    faq5A: '{{n}}+ words across 13 categories, organized into 3 difficulty levels.',
    faq6Q: 'Can multiple kids use the app?',
    faq6A: 'Yes! The app supports multiple player profiles so siblings can each track their own progress independently.',
    faq7Q: 'How does it teach vocabulary?',
    faq7A: 'Every group of 10 words climbs an 11-step practice ladder — flashcards, listening and reading quizzes, missing-letter spelling games, sentence practice and arcade games — with spaced repetition resurfacing words until they are mastered.', // persona-ok: a rule, not a catalogue count

    // Language select
    confirmLanguage: 'What language do you speak?',
    landingStatsWords: '{{n}}+ Words',
    landingStatsCategories: '13 Categories',
    landingStatsModes: '11-Step Ladder',
    landingFeaturesHeading: 'Everything your child needs',
    landingReadyTitle: 'Ready to start learning?',
    landingReadyDesc: 'Choose your language and jump right in.',
    landingLangEnglish: 'English',
    landingLangHebrew: 'עברית',
    landingLangEnDesc: 'Learn vocabulary in English',
    landingLangHeDesc: 'Full Hebrew interface',

    // UX improvements
    playerNameHint: 'Enter a name to continue',
    playerNameOptional: 'No name needed — you can add one later',
    startPlaying: 'Start playing',
    defaultPlayerName: 'Player 1',
    nameAfterQuiz: 'Nice playing! What’s your name?',
    nameAfterQuizSave: 'Save',
    learnMoreToUnlock: 'Learn more words to unlock!',
    badgeProgressQuizzes: '{{done}}/{{total}} quizzes',
    badgeProgressWords: '{{done}}/{{total}} words learned',
    badgeProgressMastered: '{{done}}/{{total}} mastered',
    badgeProgressStreak: '{{done}}/{{total}} day streak',
    badgeProgressPerfect: 'Get a perfect score on any quiz',

    // Trust signals
    trustTitle: 'Built for families',
    trustNoAds: 'No ads, no cookies',
    trustNoAdsDesc: 'Zero ads. No cookies, no personal data. Just learning.',
    trustOffline: 'Nothing to download',
    trustOfflineDesc: 'It runs in the browser on a phone, tablet or computer.',
    trustProfiles: 'Multiple profiles',
    trustProfilesDesc: 'Each child gets their own progress and stats.',
    trustHebrew: 'Hebrew support',
    trustHebrewDesc: 'Full Hebrew interface and word translations.',

    // Testimonials

    // App preview
    appPreviewTitle: 'See it in action',
    appPreviewQuestion: 'Question 3 of 10',
    appPreviewPrompt: 'What is this?',
    appPreviewDog: 'Dog',
    appPreviewCat: 'Cat',
    appPreviewFish: 'Fish',
    appPreviewBird: 'Bird',

    // Footer links
    footerVocabulary: 'Vocabulary',
    footerGuides: 'Guides',
    footerFlashcards: 'Printable Flashcards',
    footerAbout: 'About',

    // Learn mode
    swipeToBrowse: 'Swipe or use the arrows to browse',

    // Arcade layer (kidsdomath crossover): combo scoring
    comboLabel: 'Combo ×{{count}}',
    arcadeScoreLabel: 'Arcade score {{score}}',
    newBest: 'NEW BEST!',
    newBestBanner: 'NEW BEST SCORE!',
    runScore: 'Score',
    runBestCombo: 'Best combo',
    runFastAnswers: 'Fast answers',

    // Lightning Round
    lightningCta: 'Lightning — how many in {{secs}} seconds?',
    lightningTimeUp: "Time's up!",
    lightningSolvedIn: 'solved in {{secs}} seconds',
    lightningNewBest: 'NEW LIGHTNING BEST!',
    lightningBestLabel: 'Best: {{count}}',
    lightningAgain: 'Lightning Again',
    lightningTimerLabel: '{{secs}} seconds left',
    backToResults: 'Back to results',
    trySuggestedMode: 'Try {{mode}} next!',

    // Vocabulary arcade (standalone games — /games/)
    arcadeGames: 'Play Games',
    arcadeGamesDesc: 'Zap, spell and sort English words',
    resultTryGame: 'Bonus: play {{name}}!',

    // Home spotlight (build-time picks — src/components/SpotlightCards.jsx)
    spotlightTitle: "Today's picks",
    spotlightWord: 'Word of the day',
    spotlightGame: 'Game of the day',
    spotlightPlay: 'Play now',

    // Word-of-the-day check (3 probes + feedback — src/components/WordCheck.jsx)
    wcTitle: 'Word check',
    wcStepAud: 'Tap the picture you hear',
    wcStepImg: 'Which word is this?',
    wcStepTxt: 'What does it mean?',
    wcScore: '{{score}} of {{total}} right',
    wcAsk: 'Was anything off with this word?',
    wcFbImg: 'Picture unclear',
    wcFbAud: 'Sound unclear',
    wcFbHard: 'Too hard',
    wcFbOk: 'All good',
    wcThanks: 'Thanks! That helps us fix it.',
    wcBack: 'Back to home',

    // Learning cycle (guided learn→practice→advance loop)
    cycleContinue: 'Continue learning',
    cycleBatchTitle: 'Word batch {{num}} — letter {{label}}',
    cycleBatchTitleNum: 'Word batch {{num}}',
    cycleStageOf: 'Step {{step}} of {{total}}',
    cycleNextStage: 'Next: {{mode}}',
    cycleFinishBatch: 'Finish the batch!',
    cycleBatchDone: 'Batch {{num}} complete!',
    cycleBatchDoneDesc: 'You practiced {{count}} words. They will come back in reviews until you master them.',
    cycleNextBatch: 'Start batch {{num}}',
    cycleMastered: '{{count}} words mastered',
    cycleAllDone: 'You finished every batch!',
    cycleStart: 'Start learning!',
    // Practice ladder (5 steps + optional bonus, 2026-11-18; was the 11-step ladder of 2026-10-07)
    stepFlashcards: 'Flashcards',
    stepAudio: 'Listen & Pick',
    stepWordQuiz: 'Word Quiz',
    stepImageQuiz: 'Image Quiz',
    stepConveyor: 'Category Conveyor',
    stepLetterFix1: 'Missing Letter',
    stepLetterFix2: 'Two Missing Letters',
    stepLetterFix3: 'Tricky Letter',
    stepForge: 'Spelling Forge',
    stepSentence: 'Use the Word',
    stepZapper: 'Word Zapper',
    phaseMeet: 'Meet the words',
    phaseUnderstand: 'Understand',
    phaseSpell: 'Spell',
    phaseUse: 'Use',
    phaseMaster: 'Master',
    ladderTitle: 'Your practice ladder',
    ladderExplainTitle: 'How the 5 steps work',
    ladderExplainBody: 'Each group of words climbs a short ladder: first you meet them with flashcards, then you understand them by ear, by eye and by sorting them, and finally you master them at speed in an arcade game. Each step takes a few minutes, so a whole batch fits in one sitting. Words you miss come back in your reviews until you know them.',
    ladderExplainSkip: 'Want more? The bonus steps (spelling and sentences) are optional — tap any step to jump around.',
    // control arm of the ladder-next split (utils/ladderArm.js): main's 11-step explainer, unchanged
    ladderExplainTitleV1: 'How the 11 steps work',
    ladderExplainBodyV1: 'Each group of words climbs a ladder: first you meet them with flashcards, then you understand them by ear and by eye, then you learn to spell them one letter at a time, use them in a sentence, and finally master them at speed. Finishing every step builds complete knowledge of each word — hearing it, reading it, writing it and using it.',
    ladderExplainSkipV1: 'Not working on writing yet? The spelling steps can be skipped — tap any step to jump around.',
    phaseBonus: 'Bonus (optional)',
    ladderBonusHint: 'Spelling and sentences. They never block your batch.',
    reviewTodayCard: 'Words to review today ({{n}})',
    ladderStepDone: 'Done',
    ladderStepSkip: 'Skip this step',
    ladderAgainDifferent: 'Again — different words',
    ladderAgainMore: 'Again — more words',
    ladderStripLabel: 'Step {{n}} of {{total}}',
    menuMore: 'More',
    forGrownUps: 'For grown-ups',
    forTeachers: 'For teachers',
    teacherBand1: 'Band I word list',
    teacherUnits: 'Textbook units',
    teacherBattle: 'Class Battle',
    teacherPrint: 'Printable flashcards',
    skipToContent: 'Skip to content',
    slowAudio: 'Slow',
    cantHearWord: "Can't hear it? Here's the word:",
    ladderSetStarter: 'You already know these words!',
    retrySameWords: 'Again — same words',
    learnMissedFirst: 'Learn the missed words, then try again',
    moreChoices: 'More choices',
    nextQuiz: 'Next quiz',
    practiceMore: 'Five more words', // after five questions opened from the hub
    practiceGames: 'Games with these words',
    practiceMiss: 'The word is {{word}}',
    practiceAgainNote: 'The words with the orange frame come back next time.',
    practiceAll: 'All games',
    ladderPassHint: 'Get {{need}} of {{total}} right to move on',
    ladderPlayArcade: 'Play {{name}} with these words',
    ladderSetBatch: 'My next words',
    ladderSetLetters: 'By letter',
    ladderSetSurprise: 'Surprise me',
    ladderSetFresh: 'New words',
    ladderPickSet: 'Practice different words',
    mapViewKnow: 'Know the word',
    mapViewSpell: 'Spell the word',
    // Returning home "Next" card (home-next, owner 11-21; for every returning player since D4 11-26)
    hnNextLabel: 'Next for you',
    hnMreqTitle: 'Words for {{name}} to try again',
    hnMreqDesc: 'A quick quiz with {{count}} words',
    hnNotMe: 'Not me',
    hnPathDesc: 'Step {{step}} of {{total}}: {{mode}}',
    hnGameTitle: 'Try a new game: {{name}}',
    hnGameDesc: 'You\'ve been practising hard. Time to play!',
    hnLearned: '{{count}} words learned',
    hnLearnedOne: '1 word learned',
    hnLearnedZero: 'Every word you try helps you learn!',
    hnPathLine: 'My path',

  },
};

// Interface languages. Each non-en language lazy-loads its string module on
// first use (keeps the main bundle flat); adding a language = one entry here
// + an i18n-<lang>.js file (+ a word-glosses-<lang>.js if it glosses the vocab).
export const LANGS = [
  { code: 'en', native: 'English', rtl: false },
  { code: 'he', native: 'עברית', rtl: true },
  { code: 'es', native: 'Español', rtl: false },
  // ready:false = shipped as scaffolding only; hidden from the picker until its
  // string+gloss files land (AR phase). Everything else already handles it.
  { code: 'ar', native: 'العربية', rtl: true, ready: false },
];
const LOCALE_IMPORTS = {
  he: () => import('./i18n-he.js'),
  es: () => import('./i18n-es.js'),
  ar: () => import('./i18n-ar.js'),
};

// Word glosses (kid-level translation of each vocabulary word) — Hebrew lives
// inline in words.js (legacy hebrewTranslation field); other languages are lazy
// modules keyed by word id. gloss() below is the single access point.
const GLOSS_IMPORTS = {
  es: () => import('../data/word-glosses-es.js'),
  ar: () => import('../data/word-glosses-ar.js'),
};
const glosses = {};

let localeLoading = {};
export function loadLocale(lang) {
  const jobs = [];
  if (lang !== 'en' && !translations[lang] && LOCALE_IMPORTS[lang]) {
    if (!localeLoading[lang]) {
      localeLoading[lang] = LOCALE_IMPORTS[lang]().then(m => { translations[lang] = m.default; });
    }
    jobs.push(localeLoading[lang]);
  }
  if (!glosses[lang] && GLOSS_IMPORTS[lang]) {
    if (!localeLoading['g:' + lang]) {
      localeLoading['g:' + lang] = GLOSS_IMPORTS[lang]().then(m => { glosses[lang] = m.default; });
    }
    jobs.push(localeLoading['g:' + lang]);
  }
  return jobs.length ? Promise.all(jobs) : Promise.resolve();
}
// Back-compat alias (pre-multilang call sites)
export const loadHebrew = () => loadLocale('he');

// The learner-language gloss for a word: Hebrew from the word entry itself,
// other languages from their lazy module (empty string until loaded / for en).
export function gloss(word, lang) {
  if (!word) return '';
  if (lang === 'he') return word.hebrewTranslation || '';
  return glosses[lang]?.[word.id] || '';
}

export function t(key, lang = 'en', params) {
  let str = translations[lang]?.[key] || translations.en[key] || key;
  if (params) {
    Object.entries(params).forEach(([k, v]) => {
      str = str.replace(new RegExp(`\\{\\{${k}\\}\\}`, 'g'), v);
    });
  }
  return str;
}

export function isRTL(lang) {
  return lang === 'he' || lang === 'ar';
}
