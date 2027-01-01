import React, { useEffect, useState } from 'react';
import type { AppContextValue, QuestionItem, TeamScoreState, TimerPreset } from './core/types';
import { APP_FEATURES } from './core/featureRegistry';
import { loadStorage, saveStorage } from './core/storage';
import { soundEngine } from './core/soundEngine';
import { HeaderBanner } from './components/HeaderBanner';
import { BottomNav } from './components/BottomNav';
import { TIMER_PRESETS } from './features/timer/timerPresets';
import { DEFAULT_QUESTIONS } from './features/questions/defaultQuestions';
import { createEmptyNightRecord } from './features/scoreboard/scoreHelpers';

const QUESTIONS_KEY = 'mm_questions_v2';
const SCORES_KEY = 'mm_scoreboard_v2';

function loadInitialQuestions(): QuestionItem[] {
  const v2 = loadStorage<QuestionItem[] | null>(QUESTIONS_KEY, null);
  if (v2 && Array.isArray(v2) && v2.length > 0) {
    return v2;
  }
  // Preserve any custom questions added in v1 while upgrading default bank to 60 PDF questions
  const v1 = loadStorage<QuestionItem[]>('mm_questions_v1', []);
  const customOnly = v1.filter((item) => !item.id.startsWith('q-'));
  return [...customOnly, ...DEFAULT_QUESTIONS];
}

function loadInitialScoreState(): TeamScoreState {
  const saved = loadStorage<TeamScoreState | null>(SCORES_KEY, null);
  if (saved && saved.currentNight && Array.isArray(saved.archivedNights)) {
    return saved;
  }
  return {
    currentNight: createEmptyNightRecord(1),
    archivedNights: [],
  };
}

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<string>('timer');
  const [muted, setMuted] = useState<boolean>(false);
  const [activePreset, setActivePreset] = useState<TimerPreset>(TIMER_PRESETS[0]);

  const [questions, setQuestions] = useState<QuestionItem[]>(loadInitialQuestions);
  const [activeQuestion, setActiveQuestion] = useState<QuestionItem | null>(
    () => questions.find((q) => !q.asked) ?? questions[0] ?? null
  );
  const [scoreState, setScoreState] = useState<TeamScoreState>(loadInitialScoreState);

  useEffect(() => {
    saveStorage(QUESTIONS_KEY, questions);
  }, [questions]);

  useEffect(() => {
    saveStorage(SCORES_KEY, scoreState);
  }, [scoreState]);

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
  };

  const selectPreset = (preset: TimerPreset, autoRandomize = false) => {
    if (autoRandomize && preset.randomRangeSec) {
      const [minS, maxS] = preset.randomRangeSec;
      const randomSec = Math.floor(Math.random() * (maxS - minS + 1)) + minS;
      setActivePreset({ ...preset, durationSec: randomSec });
      return;
    }
    setActivePreset({ ...preset });
  };

  const openQuestionInTimer = (q: QuestionItem) => {
    setActiveQuestion(q);
    const quizPreset = TIMER_PRESETS[0];
    setActivePreset({ ...quizPreset });
    setActiveTab('timer');
  };

  const markQuestionAsked = (id: string, asked: boolean) => {
    setQuestions((prev) => prev.map((q) => (q.id === id ? { ...q, asked } : q)));
    setActiveQuestion((prev) => (prev && prev.id === id ? { ...prev, asked } : prev));
  };

  const ctx: AppContextValue = {
    activeTab,
    setActiveTab,
    activePreset,
    selectPreset,
    activeQuestion,
    setActiveQuestion,
    questions,
    setQuestions,
    scoreState,
    setScoreState,
    openQuestionInTimer,
    markQuestionAsked,
  };

  const currentFeature =
    APP_FEATURES.find((f) => f.id === activeTab) ?? APP_FEATURES[0];
  const ActiveComponent = currentFeature.Component;

  return (
    <div className="app-shell">
      <HeaderBanner
        muted={muted}
        onToggleMute={handleToggleMute}
        subtitle="دو تیم شش‌نفره • مقیاس ۱۰ برابری (۲۱۰ + بازی دُور) • یک تیم برنده"
      />
      <main style={{ flex: 1 }}>
        <ActiveComponent ctx={ctx} />
      </main>
      <BottomNav
        features={APP_FEATURES}
        activeTab={currentFeature.id}
        onSelect={setActiveTab}
      />
    </div>
  );
};

export default App;
