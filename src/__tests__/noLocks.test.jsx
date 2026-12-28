// Owner rule "skip to any game": no level tab and no lesson is ever locked.
// Both tests fail on the old code (LevelSelect disabled tabs until unlockedLevels held the level;
// getLessonStatus returned 'locked' until the previous lesson was started).
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import LevelSelect from '../components/LevelSelect';
import LearningPath from '../components/LearningPath';
import { LESSONS, getLessonStatus } from '../data/lessons';

const freshStats = {
  unlockedLevels: ['beginner'],
  bestScores: {},
  totalQuizzes: 0,
  currentStreak: 0,
  wordProgress: {},
  quizHistory: [],
  badges: [],
};

describe('no level locks', () => {
  it('a brand-new player can open the advanced tab and start a quiz there', () => {
    const onStartQuiz = vi.fn();
    render(<LevelSelect stats={freshStats} lang="en" canRead onStartQuiz={onStartQuiz} onBack={vi.fn()} />);
    const adv = screen.getByText('Advanced').closest('button');
    expect(adv).not.toBeDisabled();
    fireEvent.click(adv);
    expect(adv).toHaveAttribute('aria-current', 'true');
    fireEvent.click(screen.getByText('Image Quiz'));
    expect(onStartQuiz).toHaveBeenCalledWith('advanced', 'image');
  });

  it('every level tab shows its word count (no lock icon in place of it)', () => {
    render(<LevelSelect stats={freshStats} lang="en" canRead onStartQuiz={vi.fn()} onBack={vi.fn()} />);
    for (const name of ['Beginner', 'Intermediate', 'Advanced']) {
      expect(screen.getByText(name).closest('button').textContent).toMatch(/\d+ words/);
    }
  });

  it('the soft hint stays: the tab starts on the highest level reached', () => {
    const onStartQuiz = vi.fn();
    render(<LevelSelect stats={{ ...freshStats, unlockedLevels: ['beginner', 'intermediate'] }} lang="en" canRead onStartQuiz={onStartQuiz} onBack={vi.fn()} />);
    expect(screen.getByText('Intermediate').closest('button')).toHaveAttribute('aria-current', 'true');
  });
});

describe('no lesson locks', () => {
  it('a lesson far down the path is available with no progress at all', () => {
    expect(getLessonStatus(LESSONS[5], {}, 5, LESSONS)).toBe('available');
    expect(getLessonStatus(LESSONS[LESSONS.length - 1], {}, LESSONS.length - 1, LESSONS)).toBe('available');
  });

  it('no lesson status is ever locked', () => {
    const statuses = new Set(LESSONS.map((l, i) => getLessonStatus(l, {}, i, LESSONS)));
    expect([...statuses]).toEqual(['available']);
  });

  it('every lesson card has its Play button', () => {
    render(<LearningPath stats={{ wordProgress: {} }} lang="en" onBack={vi.fn()} onStartLesson={vi.fn()} onLearnLesson={vi.fn()} />);
    expect(screen.getAllByText('Play Quiz')).toHaveLength(LESSONS.length);
  });
});
