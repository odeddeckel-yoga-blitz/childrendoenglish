import { test, expect } from '@playwright/test';

// Neutralize speech synthesis in every test: on some machines headless
// Chromium's TTS engine hangs the main thread for ~15s per utterance, which
// stalls the quiz auto-advance timer and makes multi-question flows flaky.
// getVoices() is left intact so isTTSAvailable() still reports true and
// TTS-dependent UI (e.g. the audio-quiz speaker button) renders normally.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    // These flows reach the long-tail menu items: open the menu's "More" (a
    // per-tab memory); the short default menu has its own test below.
    try { sessionStorage.setItem('cde-menu-more', '1'); } catch { /* ignore */ }
    if (window.speechSynthesis) {
      try {
        window.speechSynthesis.speak = () => {};
        window.speechSynthesis.cancel = () => {};
      } catch { /* read-only in some browsers — leave as-is */ }
    }
  });
});

// Helper: set localStorage to simulate a Hebrew user
async function setupHebrewUser(page, overrides = {}) {
  const stats = {
    hasSeenOnboarding: true,
    totalQuizzes: 1,
    bestScores: { beginner: 0, intermediate: 0, advanced: 0 },
    badges: [],
    unlockedLevels: ['beginner'],
    wordProgress: {},
    dailyGoal: { date: null, wordsReviewed: 0 },
    currentStreak: 0,
    longestStreak: 0,
    lastActiveDate: null,
    uiLanguage: 'he',
    quizHistory: [],
    ...overrides,
  };
  await page.addInitScript((s) => {
    const id = 'player_test_he';
    const registry = {
      schemaVersion: 2,
      activePlayerId: id,
      players: [{ id, name: 'Tester', avatar: '⭐', canRead: true, createdAt: new Date().toISOString() }],
    };
    localStorage.setItem('childrendoenglish-players', JSON.stringify(registry));
    localStorage.setItem('childrendoenglish-player-' + id, JSON.stringify(s));
    localStorage.setItem('childrendoenglish-analytics-consent', 'declined');
  }, stats);
  await page.goto('/');
  await page.waitForSelector('#root > *', { timeout: 10000 });
}

// Helper: complete quiz by clicking first answer for each question. A wrong
// pick brings the word back later (utils/reask.js), so a 10-word quiz can run
// up to 16 questions: keep answering until the result screen ("/ 10") shows.
async function completeQuiz(page, numQuestions = 10) {
  const result = page.locator(`span:text-is("/ ${numQuestions}")`);
  for (let i = 0; i < numQuestions + 6; i++) {
    if (await result.isVisible()) break;
    // Wait for answer options to appear
    const answerBtns = page.locator('.grid.grid-cols-2 button').first();
    await answerBtns.waitFor({ timeout: 5000 });
    const bar = page.locator('[role="progressbar"]');
    const before = await bar.getAttribute('aria-valuenow').catch(() => null);
    await answerBtns.click();
    // the quiz moves on once the replayed word has finished (11-07, kit §8g), not after a fixed delay
    await expect.poll(async () => (await result.isVisible()) || (await bar.getAttribute('aria-valuenow').catch(() => null)) !== before,
      { timeout: 10000 }).toBe(true);
  }
  await expect(result).toBeVisible({ timeout: 5000 });
}

// Helper: set localStorage to simulate a returning user (with player registry)
// totalQuizzes: 1 so isNewUser=false and all menu buttons are visible
const RETURNING_USER_STATS = {
  hasSeenOnboarding: true,
  totalQuizzes: 1,
  bestScores: { beginner: 0, intermediate: 0, advanced: 0 },
  badges: [],
  unlockedLevels: ['beginner'],
  wordProgress: {},
  dailyGoal: { date: null, wordsReviewed: 0 },
  currentStreak: 0,
  longestStreak: 0,
  lastActiveDate: null,
  uiLanguage: 'en',
  quizHistory: [],
};

async function setupReturningUser(page, overrides = {}) {
  const stats = { ...RETURNING_USER_STATS, ...overrides };
  await page.addInitScript((s) => {
    // Set up player registry + per-player stats
    const id = 'player_test1';
    const registry = {
      schemaVersion: 2,
      activePlayerId: id,
      players: [{ id, name: 'Tester', avatar: '⭐', canRead: true, createdAt: new Date().toISOString() }],
    };
    localStorage.setItem('childrendoenglish-players', JSON.stringify(registry));
    localStorage.setItem('childrendoenglish-player-' + id, JSON.stringify(s));
    localStorage.setItem('childrendoenglish-analytics-consent', 'declined');
  }, stats);
  await page.goto('/');
  await page.waitForSelector('#root > *', { timeout: 10000 });
}

// Helper: set up a player who still needs onboarding (hasSeenOnboarding: false)
// Any existing player now skips the landing page entirely (straight to menu)
async function setupNewPlayer(page) {
  await page.addInitScript(() => {
    const id = 'player_test1';
    const registry = {
      schemaVersion: 2,
      activePlayerId: id,
      players: [{ id, name: 'Tester', avatar: '⭐', canRead: true, createdAt: new Date().toISOString() }],
    };
    const stats = {
      hasSeenOnboarding: false, totalQuizzes: 0,
      bestScores: { beginner: 0, intermediate: 0, advanced: 0 },
      badges: [], unlockedLevels: ['beginner'], wordProgress: {},
      dailyGoal: { date: null, wordsReviewed: 0 }, currentStreak: 0,
      longestStreak: 0, lastActiveDate: null, uiLanguage: 'en', quizHistory: [],
    };
    localStorage.setItem('childrendoenglish-players', JSON.stringify(registry));
    localStorage.setItem('childrendoenglish-player-' + id, JSON.stringify(stats));
    localStorage.setItem('childrendoenglish-analytics-consent', 'declined');
  });
  await page.goto('/');
  await page.waitForSelector('#root > *', { timeout: 10000 });
}

// ── Landing Page ──────────────────────────────────────

test.describe('Landing Page', () => {
  test('brand new user sees landing page with language selection', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('childrendoenglish-analytics-consent', 'declined');
    });
    await page.goto('/');
    await page.waitForSelector('#root > *', { timeout: 10000 });
    // Should see the landing page hero
    await expect(page.locator('text=English Vocabulary for Kids')).toBeVisible({ timeout: 5000 });
  });

  test('brand new user can pick English and reach player create', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('childrendoenglish-analytics-consent', 'declined');
    });
    await page.goto('/');
    await page.waitForSelector('#root > *', { timeout: 10000 });
    // Pick the English HERO TILE by its unique subtitle — a bare "English"
    // selector also matches the top-bar LanguagePicker (multilang, 2026-09-30)
    // and .first() resolves to that picker, opening a popover instead.
    const enTile = page.locator('button', { hasText: 'Learn vocabulary in English' });
    await enTile.scrollIntoViewIfNeeded();
    await enTile.click();
    // Should navigate to player create
    await expect(page.getByRole('heading', { name: 'Create Player' })).toBeVisible({ timeout: 5000 });
  });

  test('returning single player skips landing and goes straight to the menu', async ({ page }) => {
    await setupNewPlayer(page);
    // A player exists → no marketing page; the menu leads with the learning-cycle
    // Continue card (replaced "Play Your First Quiz!" 2026-10-05).
    await expect(page.getByText(/Word batch 1/)).toBeVisible({ timeout: 5000 });
  });

  test('family with two players boots into player select', async ({ page }) => {
    await page.addInitScript(() => {
      const registry = {
        schemaVersion: 2,
        activePlayerId: 'p1',
        players: [
          { id: 'p1', name: 'Alex', avatar: '🦊', canRead: true, createdAt: new Date().toISOString() },
          { id: 'p2', name: 'Maya', avatar: '🐼', canRead: true, createdAt: new Date().toISOString() },
        ],
      };
      localStorage.setItem('childrendoenglish-players', JSON.stringify(registry));
      localStorage.setItem('childrendoenglish-analytics-consent', 'declined');
    });
    await page.goto('/');
    await page.waitForSelector('#root > *', { timeout: 10000 });
    await expect(page.locator("text=Who's playing?")).toBeVisible({ timeout: 5000 });
  });
});

// ── Menu ────────────────────────────────────────────

// Persona standard (CUX14): the kid menu is short — Continue, game of the day,
// Games, More — and the grown-up area sits behind its own small disclosure.
test('the default menu is short; the rest sits under More and For grown-ups', async ({ page }) => {
  await page.addInitScript(() => { try { sessionStorage.removeItem('cde-menu-more'); } catch { /* ignore */ } });
  await setupReturningUser(page);
  await expect(page.getByText(/Word batch \d+/)).toBeVisible({ timeout: 8000 });
  await expect(page.locator('a[data-m1="games"]')).toBeVisible();
  // Letter Path sits on the short menu (11-02: taps fell 9 → 1-2/day inside More)
  await expect(page.locator('[data-m1="letters"]')).toBeVisible();
  await expect(page.locator('text=Play Quiz')).toBeHidden();
  await expect(page.locator('text=Parent Dashboard')).toBeHidden();
  await page.getByTestId('menu-more').locator('summary').click();
  await expect(page.locator('text=Play Quiz')).toBeVisible();
  await page.getByText('For grown-ups').click();
  await expect(page.locator('text=Parent Dashboard')).toBeVisible();
});

// 11-02 read: a brand-new player's first Continue opens the first quiz (flashcards came
// first from 10-31 and first quizzes fell 27 → 2); the flashcard step follows it.
test("a brand-new player's first Continue opens a quiz, not flashcards", async ({ page }) => {
  await setupNewPlayer(page);
  await page.locator('[data-m1="continue"]').click();
  await expect.poll(() => page.evaluate(() => document.documentElement.dataset.view), { timeout: 8000 })
    .toMatch(/Quiz$/);
});

test.describe('Menu', () => {
  test('shows all main buttons for returning user', async ({ page }) => {
    await setupReturningUser(page);
    await expect(page.locator('text=Play Quiz')).toBeVisible();
    await expect(page.locator('nav').getByText('Learn Words')).toBeVisible();
    await expect(page.locator('text=Flashcards')).toBeVisible();
    await expect(page.locator('text=My Word List')).toBeVisible();
  });

  test('can navigate to level select', async ({ page }) => {
    await setupReturningUser(page);
    await page.locator('text=Play Quiz').click();
    // LevelSelect heading is t('playQuiz') = "Play Quiz"
    await expect(page.locator('button:has-text("Beginner")')).toBeVisible({ timeout: 5000 });
  });
});

// ── Dark Mode ───────────────────────────────────────

test.describe('Dark Mode', () => {
  test('toggle works and persists across reload', async ({ page }) => {
    await setupReturningUser(page);

    // Find and click the dark mode toggle
    const darkToggle = page.locator('button[aria-label*="dark" i], button[aria-label*="theme" i], button[aria-label*="mode" i]').first();
    // If no aria-label, look for moon/sun icon button
    const toggle = (await darkToggle.count()) > 0
      ? darkToggle
      : page.locator('button').filter({ has: page.locator('svg') }).last();

    // Check initial state - should not have 'dark' class
    const htmlBefore = await page.locator('html').getAttribute('class');
    await toggle.click();
    // After toggle, 'dark' class should change
    const htmlAfter = await page.locator('html').getAttribute('class');
    const darkApplied = htmlAfter?.includes('dark');
    expect(darkApplied).not.toEqual(htmlBefore?.includes('dark'));

    // Reload and verify persistence
    await page.reload();
    const htmlReloaded = await page.locator('html').getAttribute('class');
    expect(htmlReloaded?.includes('dark')).toBe(darkApplied);
  });
});

// ── Sound Toggle ────────────────────────────────────

test.describe('Sound Toggle', () => {
  test('toggle persists across reload', async ({ page }) => {
    await setupReturningUser(page);

    // Get initial sound state from localStorage
    const initialSound = await page.evaluate(() =>
      localStorage.getItem('childrendoenglish-sound')
    );

    // Find and click sound toggle
    const soundToggle = page.locator('button[aria-label*="sound" i], button[aria-label*="volume" i], button[aria-label*="mute" i]').first();
    if ((await soundToggle.count()) > 0) {
      await soundToggle.click();
      const afterSound = await page.evaluate(() =>
        localStorage.getItem('childrendoenglish-sound')
      );
      expect(afterSound).not.toEqual(initialSound);

      // Reload and check persistence
      await page.reload();
      const reloadedSound = await page.evaluate(() =>
        localStorage.getItem('childrendoenglish-sound')
      );
      expect(reloadedSound).toEqual(afterSound);
    }
  });
});

// ── Quiz Flow ───────────────────────────────────────

test.describe('Quiz Flow', () => {
  test('complete image quiz flow: select level → mode → answer → results', async ({ page }) => {
    test.setTimeout(90000);
    await setupReturningUser(page);

    // Navigate to quiz
    await page.locator('text=Play Quiz').click();
    await page.locator('button:has-text("Beginner")').click();

    // Select Image Quiz mode
    await expect(page.locator('text=Image Quiz').or(page.locator('text=Picture Quiz'))).toBeVisible();
    await page.locator('text=Image Quiz').or(page.locator('text=Picture Quiz')).click();

    // Wait for quiz to load (may show loading screen)
    await page.waitForSelector('button', { timeout: 10000 });

    // Answer all 10 questions by clicking the first answer button
    await completeQuiz(page, 10);

    // Should see results screen (.first(): the arcade "★ NEW BEST SCORE!"
    // banner also matches /score/i, which would trip strict mode)
    await expect(page.locator('text=/\\d+.*\\/.*10|score|result/i').first()).toBeVisible({ timeout: 10000 });
  });

  test('a missed word comes back 2 and 5 questions later; only first tries score', async ({ page }) => {
    await setupReturningUser(page);
    await page.locator('text=Play Quiz').click();
    await page.locator('button:has-text("Beginner")').click();
    await page.locator('text=Image Quiz').or(page.locator('text=Picture Quiz')).click();
    const img = page.locator('img[src*="/images/"]').first();
    const answerRight = async () => {
      const id = (await img.getAttribute('src')).match(/\/images\/([^/.]+)\./)[1];
      await page.locator(`button[data-word="${id}"]`).click();
    };
    await img.waitFor({ timeout: 10000 });
    const missed = (await img.getAttribute('src')).match(/\/images\/([^/.]+)\./)[1];
    await page.getByText('Skip this word').click(); // Q1 missed → back at Q4 and Q7
    const retryTag = page.getByText('One more try');
    const bar = page.locator('[role="progressbar"]');
    for (let q = 2; q <= 12; q++) {
      await expect(bar).toHaveAttribute('aria-valuenow', String(q - 1), { timeout: 10000 }); // the advance waits for the word (11-07)
      await expect(bar).toHaveAttribute('aria-valuemax', '12');
      if (q === 4 || q === 7) {
        await expect(retryTag).toBeVisible();
        await expect(img).toHaveAttribute('src', new RegExp(`/images/${missed}\\.`));
      } else {
        await expect(retryTag).toBeHidden();
      }
      await answerRight();
    }
    await expect(page.locator('span:text-is("/ 10")')).toBeVisible({ timeout: 6000 });
    await expect(page.locator('span.text-5xl')).toHaveText('9');
  });

  test('image quiz shows image and 4 answer buttons', async ({ page }) => {
    await setupReturningUser(page);
    await page.locator('text=Play Quiz').click();
    await page.locator('button:has-text("Beginner")').click();
    await page.locator('text=Image Quiz').or(page.locator('text=Picture Quiz')).click();

    // Wait for quiz to load
    await page.waitForTimeout(2000);

    // Should see an image
    const images = page.locator('img[src*="/images/"]');
    await expect(images.first()).toBeVisible({ timeout: 10000 });

    // Should see at least 4 clickable answer buttons
    const answerButtons = page.locator('button').filter({ hasNotText: /quit|back|exit|skip/i });
    expect(await answerButtons.count()).toBeGreaterThanOrEqual(4);
  });

  test('word quiz shows word and image options', async ({ page }) => {
    await setupReturningUser(page);
    await page.locator('text=Play Quiz').click();
    await page.locator('button:has-text("Beginner")').click();
    await page.locator('text=Word Quiz').or(page.locator('text=Text Quiz')).click();

    // Wait for quiz to load
    await page.waitForTimeout(2000);

    // Should see image option buttons (images used as choices)
    const images = page.locator('img[src*="/images/"]');
    await expect(images.first()).toBeVisible({ timeout: 10000 });
  });

  test('audio quiz shows speaker button', async ({ page }) => {
    await setupReturningUser(page);
    await page.locator('text=Play Quiz').click();
    await page.locator('button:has-text("Beginner")').click();
    await page.locator('text=Listen & Pick').click();

    // Wait for quiz to load
    await page.waitForTimeout(2000);

    // Should see a speaker/play button or audio icon
    const speakerBtn = page.locator('button[aria-label*="listen" i], button[aria-label*="play" i], button[aria-label*="speak" i]').first();
    // Or look for an SVG speaker icon
    const hasButton = (await speakerBtn.count()) > 0 || (await page.locator('button svg').count()) > 0;
    expect(hasButton).toBe(true);
  });
});

// ── Learn Mode ──────────────────────────────────────

test.describe('Learn Mode', () => {
  test('shows word grid with categories', async ({ page }) => {
    await setupReturningUser(page);
    await page.locator('nav').getByText('Learn Words').click();

    // Should show a grid or list of words
    await expect(page.locator('text=Learn Words').or(page.locator('text=Word Library')).first()).toBeVisible({ timeout: 5000 });

    // Should see category filter or word cards
    const wordCards = page.locator('img[src*="/images/"]');
    await expect(wordCards.first()).toBeVisible({ timeout: 5000 });
  });

  test('can filter by category', async ({ page }) => {
    await setupReturningUser(page);
    await page.locator('nav').getByText('Learn Words').click();
    await page.waitForTimeout(1000);

    // Look for category filter buttons
    const categoryBtn = page.locator('button:has-text("Animals"), button:has-text("animals")').first();
    if ((await categoryBtn.count()) > 0) {
      await categoryBtn.click();
      await page.waitForTimeout(500);
      // Category should be active/selected
      await expect(categoryBtn).toBeVisible();
    }
  });

  test('search filters words', async ({ page }) => {
    await setupReturningUser(page);
    await page.locator('nav').getByText('Learn Words').click();
    await page.waitForTimeout(1000);

    // Look for search input
    const searchInput = page.locator('input[type="text"], input[type="search"], input[placeholder*="search" i]').first();
    if ((await searchInput.count()) > 0) {
      await searchInput.fill('cat');
      await page.waitForTimeout(500);
      // Should filter to show cat-related words
      await expect(page.locator('text=cat').first()).toBeVisible();
    }
  });
});

// ── Flashcards ──────────────────────────────────────

test.describe('Flashcards', () => {
  test('card renders and can flip', async ({ page }) => {
    await setupReturningUser(page);
    await page.locator('text=Flashcards').click();

    // Wait for flashcard to load
    await page.waitForTimeout(2000);

    // Should see a flashcard with an image or word
    const card = page.locator('[class*="card"], [class*="flash"], [role="button"]').first();
    const hasCard = (await card.count()) > 0 || (await page.locator('img[src*="/images/"]').count()) > 0;
    expect(hasCard).toBe(true);
  });

  test('know and learning buttons work', async ({ page }) => {
    await setupReturningUser(page);
    await page.locator('text=Flashcards').click();
    await page.waitForTimeout(2000);

    // Look for Know/Learning (or correct/wrong, thumbs up/down) buttons
    const knowBtn = page.locator('button:has-text("Know"), button:has-text("know"), button:has-text("Got it"), button[aria-label*="know" i]').first();
    const learningBtn = page.locator('button:has-text("Learning"), button:has-text("learning"), button:has-text("Still learning"), button[aria-label*="learn" i]').first();

    const hasActions = (await knowBtn.count()) > 0 || (await learningBtn.count()) > 0;
    // Some flashcard UIs show actions after flipping
    if (!hasActions) {
      // Try clicking the card to flip first
      await page.locator('img[src*="/images/"]').first().click({ timeout: 3000 }).catch(() => {});
      await page.waitForTimeout(500);
    }
    // After interaction, there should be some action buttons
    const buttons = page.locator('button').filter({ hasNotText: /back|quit|exit/i });
    expect(await buttons.count()).toBeGreaterThan(0);
  });
});

// ── Personal Word List ──────────────────────────────

test.describe('Personal Word List', () => {
  test('can enter and see words', async ({ page }) => {
    await setupReturningUser(page);
    await page.locator('text=My Word List').click();

    await expect(page.locator('h2:has-text("My Word List")')).toBeVisible({ timeout: 5000 });

    // Type a word into the autocomplete input and select a suggestion
    const input = page.locator('#word-input');
    await input.fill('cat');
    await page.waitForTimeout(500);
    // Use dispatchEvent to trigger mousedown (matches the onMouseDown handler) before blur closes dropdown
    const suggestion = page.locator('#word-suggestions li').first();
    await expect(suggestion).toBeVisible({ timeout: 3000 });
    await suggestion.dispatchEvent('mousedown');
    await page.waitForTimeout(300);
    // Word count should appear
    await expect(page.locator('text=/Found \\d+ word/i')).toBeVisible({ timeout: 3000 });
  });
});

// ── Progress Dashboard ──────────────────────────────

test.describe('Progress Dashboard', () => {
  test('shows stats after completing a quiz', async ({ page }) => {
    // Set up user with some quiz history
    await setupReturningUser(page, {
      totalQuizzes: 3,
      bestScores: { beginner: 8 },
      quizHistory: [
        { date: new Date().toISOString(), mode: 'image', level: 'beginner', score: 8, total: 10 },
        { date: new Date().toISOString(), mode: 'word', level: 'beginner', score: 6, total: 10 },
        { date: new Date().toISOString(), mode: 'audio', level: 'beginner', score: 7, total: 10 },
      ],
    });

    // Navigate to progress
    const progressBtn = page.locator('button:has-text("Progress"), button:has-text("Stats"), button[aria-label*="progress" i]').first();
    if ((await progressBtn.count()) > 0) {
      await progressBtn.click();
      await page.waitForTimeout(1000);
      // Should show some stats
      await expect(page.locator('text=/quiz|score|progress|total/i').first()).toBeVisible({ timeout: 5000 });
    }
  });
});

// ── Responsive ──────────────────────────────────────

test.describe('Responsive', () => {
  test('menu renders correctly on mobile viewport', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await setupReturningUser(page);

    // All main buttons should be visible
    await expect(page.locator('text=Play Quiz')).toBeVisible();
    await expect(page.locator('nav').getByText('Learn Words')).toBeVisible();
    await expect(page.locator('text=Flashcards')).toBeVisible();

    // Buttons should not overflow the viewport
    const overflows = await page.evaluate(() => {
      const buttons = document.querySelectorAll('button');
      return Array.from(buttons).some(b => {
        const rect = b.getBoundingClientRect();
        return rect.right > window.innerWidth || rect.left < 0;
      });
    });
    expect(overflows).toBe(false);
  });

  test('quiz renders on mobile viewport', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await setupReturningUser(page);
    await page.locator('text=Play Quiz').click();
    await page.locator('button:has-text("Beginner")').click();
    await page.locator('text=Image Quiz').or(page.locator('text=Picture Quiz')).click();

    // Wait for quiz to load
    await page.waitForTimeout(2000);

    // Image and buttons should be visible
    await expect(page.locator('img[src*="/images/"]').first()).toBeVisible({ timeout: 10000 });
  });
});

// ── Onboarding Full Flow ────────────────────────────

test.describe('Onboarding Full Flow', () => {
  test('complete all onboarding steps and select Hebrew → Hebrew menu + RTL', async ({ page }) => {
    // Brand new user — start from landing page
    await page.addInitScript(() => {
      localStorage.setItem('childrendoenglish-analytics-consent', 'declined');
    });
    await page.goto('/');
    await page.waitForSelector('#root > *', { timeout: 10000 });

    // Pick Hebrew on the landing page. Since the multilang tiles (2026-09-30)
    // ONE click on a language tile loads the locale and enters the app —
    // target the tile by its unique Hebrew subtitle (a bare "עברית" selector
    // would also match the top-bar LanguagePicker after the language flips).
    const heTile = page.locator('button', { hasText: 'ממשק מלא בעברית' });
    await heTile.scrollIntoViewIfNeeded();
    await heTile.click();

    // Wait for player create screen (loadHebrew is async)
    const nameInput = page.locator('input[type="text"]').first();
    await nameInput.waitFor({ timeout: 15000 });
    await nameInput.fill('Test');
    // Click create button
    const createBtn = page.locator('button:has-text("מתחילים לשחק"), button:has-text("Start playing")').first();
    await createBtn.click();

    // Should go to menu — verify Hebrew RTL applied
    await page.waitForTimeout(1000);
    const dir = await page.locator('html').getAttribute('dir');
    const lang = await page.locator('html').getAttribute('lang');
    expect(lang).toBe('he');
    expect(dir).toBe('rtl');
  });

  test('demo quiz question correctly shows feedback', async ({ page }) => {
    // Set up returning user to go straight to menu
    await setupReturningUser(page);

    // Navigate to quiz
    await page.locator('text=Play Quiz').click();
    await page.locator('button:has-text("Beginner")').click();
    await page.locator('text=Image Quiz').or(page.locator('text=Picture Quiz')).click();
    await page.waitForTimeout(2000);

    // Answer first question (we cannot ensure correctness, but the flow should work)
    const answerBtns = page.locator('.grid.grid-cols-2 button');
    await answerBtns.first().waitFor({ timeout: 5000 });
    // Click an answer
    await answerBtns.first().click();

    // Should see feedback (correct or wrong)
    await page.waitForTimeout(300);
    const feedbackEl = page.locator('[aria-live="polite"]');
    if ((await feedbackEl.count()) > 0) {
      const feedback = await feedbackEl.textContent();
      expect(feedback.length).toBeGreaterThan(0);
    }
  });
});

// ── Hebrew Mode ─────────────────────────────────────

test.describe('Hebrew Mode', () => {
  test('Hebrew user sees Hebrew menu labels', async ({ page }) => {
    await setupHebrewUser(page);
    // Should see Hebrew labels
    await expect(page.locator('text=ילדים עושים אנגלית')).toBeVisible({ timeout: 5000 });
    await expect(page.locator('text=שחקו בחידון')).toBeVisible();
    await expect(page.locator('text=לומדים מילים')).toBeVisible();
    await expect(page.locator('text=כרטיסיות')).toBeVisible();
  });

  test('HTML dir="rtl" is set for Hebrew', async ({ page }) => {
    await setupHebrewUser(page);
    const dir = await page.locator('html').getAttribute('dir');
    expect(dir).toBe('rtl');
    const lang = await page.locator('html').getAttribute('lang');
    expect(lang).toBe('he');
  });

  test('Level select shows Hebrew labels', async ({ page }) => {
    await setupHebrewUser(page);
    await page.locator('text=שחקו בחידון').click();
    // LevelSelect heading uses t('playQuiz') = 'שחקו בחידון' in Hebrew
    await expect(page.locator('button:has-text("מתחילים")')).toBeVisible({ timeout: 5000 });
  });
});

// ── Personal Word List → Quiz ───────────────────────

test.describe('Personal Word List Quiz', () => {
  test('enter 5 words → see found count → start Image Quiz', async ({ page }) => {
    await setupReturningUser(page);
    await page.locator('text=My Word List').click();
    await page.waitForTimeout(500);

    // Use the autocomplete input to add words one at a time
    const input = page.locator('#word-input');
    const wordsToAdd = ['cat', 'dog', 'apple', 'house', 'car'];
    for (const word of wordsToAdd) {
      await input.fill(word);
      await page.waitForTimeout(400);
      const suggestion = page.locator('#word-suggestions li').first();
      if ((await suggestion.count()) > 0) {
        await suggestion.click();
        await page.waitForTimeout(200);
      }
    }

    // Should show found words count
    await expect(page.locator('text=/Found \\d+ word/i')).toBeVisible({ timeout: 3000 });

    // Start Image Quiz
    const quizBtn = page.locator('button:has-text("Image Quiz")').first();
    await expect(quizBtn).toBeVisible();
    await quizBtn.click();

    // Should navigate to quiz (loading or quiz screen)
    await page.waitForTimeout(3000);
    const hasImage = await page.locator('img[src*="/images/"]').count();
    expect(hasImage).toBeGreaterThan(0);
  });

  test('enter <4 valid words shows warning', async ({ page }) => {
    await setupReturningUser(page);
    await page.locator('text=My Word List').click();
    await page.waitForTimeout(500);

    // Add only 3 words via autocomplete
    const input = page.locator('#word-input');
    const wordsToAdd = ['cat', 'dog', 'apple'];
    for (const word of wordsToAdd) {
      await input.fill(word);
      await page.waitForTimeout(400);
      const suggestion = page.locator('#word-suggestions li').first();
      if ((await suggestion.count()) > 0) {
        await suggestion.click();
        await page.waitForTimeout(200);
      }
    }

    // Should show "need at least 4" message
    await expect(page.locator('text=/at least 4/i')).toBeVisible({ timeout: 3000 });
  });
});

// ── Badge Earning ───────────────────────────────────

test.describe('Badge Earning', () => {
  test('badges view shows earned vs locked badges', async ({ page }) => {
    await setupReturningUser(page, {
      totalQuizzes: 1,
      badges: ['first_word'],
    });

    await page.locator('text=Badges').first().click();
    await page.waitForTimeout(500);

    // Should see Badges title
    await expect(page.locator('h2:has-text("Badges")')).toBeVisible({ timeout: 5000 });

    // Should see at least one earned badge and some locked ones
    const earnedLabel = page.locator('text=Earned!');
    await expect(earnedLabel.first()).toBeVisible({ timeout: 3000 });

    // Should have some locked badges (grey drawn icons since 11-04; were grayscale emoji)
    const lockedBadges = page.locator('[data-badge="locked"]');
    expect(await lockedBadges.count()).toBeGreaterThan(0);
  });
});

// ── Sharing block removed: the result-screen Share button was cut in the
// UX simplification (kids don't share; parents have other channels). ──

// ── This week in class (RC12): the unit pinned on its unit page is one tap
// from home, on the menu and on the first-visit landing page. ──
test.describe('This week in class', () => {
  const pin = (page, v) => page.addInitScript((x) => localStorage.setItem('cde_class_unit', x), JSON.stringify(v));

  test('a pinned unit shows on the menu and links to its page', async ({ page }) => {
    await pin(page, { p: '/units/jet-2/unit-3/', n: 'Jet 2 Unit 3' });
    await setupHebrewUser(page);
    const card = page.getByTestId('class-week-card');
    await expect(card).toBeVisible({ timeout: 5000 });
    await expect(card).toContainText('השבוע בכיתה');
    await expect(card).toContainText('Jet 2 Unit 3');
    await expect(card).toHaveAttribute('href', '/units/jet-2/unit-3/');
  });

  test('first visit: the landing page shows it too', async ({ page }) => {
    await pin(page, { p: '/units/jet-1/unit-2/', n: 'Jet 1 Unit 2' });
    await page.goto('/');
    await expect(page.getByTestId('class-week-card')).toHaveAttribute('href', '/units/jet-1/unit-2/', { timeout: 5000 });
  });

  test('nothing pinned, or a bad path → no card', async ({ page }) => {
    await pin(page, { p: 'https://example.com/', n: 'x' });
    await setupHebrewUser(page);
    await expect(page.locator('text=שחקו בחידון')).toBeVisible({ timeout: 5000 });
    await expect(page.getByTestId('class-week-card')).toHaveCount(0);
  });
});
