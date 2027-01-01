import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Square,
  RotateCcw,
  SlidersHorizontal,
  Shuffle,
  Eye,
  EyeOff,
  CheckCircle2,
  XCircle,
  SkipForward,
  Volume2,
  Sparkles,
  Users,
  UserCheck,
} from 'lucide-react';
import type { AppContextValue, QuizSeatEntry, TimerPreset } from '../../core/types';
import { formatDurationLabel, formatSecondsDisplay, toPersianDigits } from '../../core/persian';
import { soundEngine } from '../../core/soundEngine';
import { BellMotif, HourglassMotif } from '../../components/MotifArt';
import { TIMER_PRESETS } from './timerPresets';
import { QuizSeatsPanel } from './QuizSeatsPanel';

type TimerPhase = 'idle' | 'prep' | 'running' | 'paused' | 'ringing';

export const TimerFeature: React.FC<{ ctx: AppContextValue }> = ({ ctx }) => {
  const {
    activePreset,
    selectPreset,
    activeQuestion,
    setActiveQuestion,
    questions,
    markQuestionAsked,
    scoreState,
    setScoreState,
  } = ctx;

  const [durationSec, setDurationSec] = useState<number>(activePreset.durationSec);
  const [ringDurationSec, setRingDurationSec] = useState<number>(activePreset.ringDurationSec);
  const [urgentThresholdSec, setUrgentThresholdSec] = useState<number>(
    activePreset.urgentThresholdSec
  );
  const [tickAlways, setTickAlways] = useState<boolean>(activePreset.tickAlways);
  const [fastTick, setFastTick] = useState<boolean>(true);
  const [hideRemaining, setHideRemaining] = useState<boolean>(Boolean(activePreset.hideRemaining));

  const [phase, setPhase] = useState<TimerPhase>('idle');
  const [remainingMs, setRemainingMs] = useState<number>(activePreset.durationSec * 1000);
  const [prepRemainingMs, setPrepRemainingMs] = useState<number>(3000);

  const [showCustomPanel, setShowCustomPanel] = useState(false);
  const [customMinutes, setCustomMinutes] = useState(0);
  const [customSeconds, setCustomSeconds] = useState(5);
  const [showAnswers, setShowAnswers] = useState(true);

  // Quiz seating & 3-second reading pause mode
  const [turnMode, setTurnMode] = useState<boolean>(true);
  const [readPauseSec, setReadPauseSec] = useState<number>(3);
  const [autoStartAfterPause, setAutoStartAfterPause] = useState<boolean>(true);
  const [currentSeatIdx, setCurrentSeatIdx] = useState<number>(0);
  const [showSeatsPanel, setShowSeatsPanel] = useState<boolean>(false);

  const endTimestampRef = useRef<number>(0);
  const prepEndTimestampRef = useRef<number>(0);
  const lastTickTimeRef = useRef<number>(0);
  const tockToggleRef = useRef<boolean>(false);
  const ringTimeoutRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);

  const seats = scoreState.currentNight.quizSeats;
  const safeSeatIdx = seats.length > 0 ? currentSeatIdx % seats.length : 0;
  const currentSeat = seats[safeSeatIdx];
  const nextSeat = seats.length > 1 ? seats[(safeSeatIdx + 1) % seats.length] : null;

  const clearTimers = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (ringTimeoutRef.current !== null) {
      window.clearTimeout(ringTimeoutRef.current);
      ringTimeoutRef.current = null;
    }
  };

  useEffect(() => {
    clearTimers();
    soundEngine.stopBell();
    setPhase('idle');
    setDurationSec(activePreset.durationSec);
    setRingDurationSec(activePreset.ringDurationSec);
    setUrgentThresholdSec(activePreset.urgentThresholdSec);
    setTickAlways(activePreset.tickAlways);
    setHideRemaining(Boolean(activePreset.hideRemaining));
    setRemainingMs(activePreset.durationSec * 1000);
    setCustomMinutes(Math.floor(activePreset.durationSec / 60));
    setCustomSeconds(activePreset.durationSec % 60);
    lastTickTimeRef.current = 0;
  }, [activePreset]);

  useEffect(() => {
    return () => {
      clearTimers();
      soundEngine.stopBell();
    };
  }, []);

  const triggerEndRing = () => {
    clearTimers();
    setPhase('ringing');
    setRemainingMs(0);

    const ringMs = Math.max(500, ringDurationSec * 1000);
    soundEngine.playBell(ringMs);

    ringTimeoutRef.current = window.setTimeout(() => {
      soundEngine.stopBell();
      setPhase('idle');
      setRemainingMs(durationSec * 1000);
      lastTickTimeRef.current = 0;
      ringTimeoutRef.current = null;
    }, ringMs);
  };

  const beginCountdownNow = (fromRemainingMs?: number) => {
    clearTimers();
    soundEngine.unlock();
    const startMs = fromRemainingMs && fromRemainingMs > 0 ? fromRemainingMs : durationSec * 1000;
    const now = performance.now();
    endTimestampRef.current = now + startMs;
    lastTickTimeRef.current = now;

    const initialCeil = Math.ceil(startMs / 1000);
    const isUrgent = initialCeil <= urgentThresholdSec;
    if (tickAlways || isUrgent) {
      tockToggleRef.current = false;
      soundEngine.playTick(false, isUrgent);
    }

    setRemainingMs(startMs);
    setPhase('running');
  };

  // Prep (3-second reading pause) loop
  useEffect(() => {
    if (phase !== 'prep') return;

    const prepLoop = () => {
      const left = Math.max(0, prepEndTimestampRef.current - performance.now());
      setPrepRemainingMs(left);
      if (left <= 0) {
        beginCountdownNow(durationSec * 1000);
        return;
      }
      rafRef.current = requestAnimationFrame(prepLoop);
    };

    rafRef.current = requestAnimationFrame(prepLoop);
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [phase, durationSec]);

  // Main countdown loop with rapid tick-tock
  useEffect(() => {
    if (phase !== 'running') return;

    const loop = () => {
      const now = performance.now();
      const leftMs = Math.max(0, endTimestampRef.current - now);
      setRemainingMs(leftMs);

      const ceilSec = Math.ceil(leftMs / 1000);
      const isUrgent = ceilSec > 0 && ceilSec <= urgentThresholdSec;
      if (leftMs > 0 && (tickAlways || isUrgent)) {
        const normalStep = fastTick ? 420 : 850;
        const urgentStep = fastTick ? 210 : 380;
        const intervalMs = isUrgent ? urgentStep : normalStep;
        if (now - lastTickTimeRef.current >= intervalMs) {
          lastTickTimeRef.current = now;
          tockToggleRef.current = !tockToggleRef.current;
          soundEngine.playTick(tockToggleRef.current, isUrgent);
        }
      }

      if (leftMs <= 0) {
        triggerEndRing();
        return;
      }

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [phase, tickAlways, fastTick, urgentThresholdSec, ringDurationSec, durationSec]);

  const handleStart = () => {
    soundEngine.unlock();
    if (phase === 'ringing') {
      soundEngine.stopBell();
      clearTimers();
    }
    if (phase === 'prep') {
      beginCountdownNow(durationSec * 1000);
      return;
    }
    const startMs = phase === 'paused' ? remainingMs : durationSec * 1000;
    beginCountdownNow(startMs);
  };

  const handleStop = () => {
    clearTimers();
    soundEngine.stopBell();
    if (phase === 'running') {
      setPhase('paused');
    } else if (phase === 'prep' || phase === 'ringing') {
      setPhase('idle');
      setRemainingMs(durationSec * 1000);
      lastTickTimeRef.current = 0;
    }
  };

  const handleReset = () => {
    clearTimers();
    soundEngine.stopBell();
    setPhase('idle');
    setRemainingMs(durationSec * 1000);
    lastTickTimeRef.current = 0;
  };

  const handleRandomizeBomb = () => {
    if (!activePreset.randomRangeSec) return;
    const [minS, maxS] = activePreset.randomRangeSec;
    const randomSec = Math.floor(Math.random() * (maxS - minS + 1)) + minS;
    clearTimers();
    soundEngine.stopBell();
    setPhase('idle');
    setDurationSec(randomSec);
    setRemainingMs(randomSec * 1000);
    lastTickTimeRef.current = 0;
  };

  const applyCustomTimer = () => {
    const total = Math.max(1, customMinutes * 60 + customSeconds);
    const customPreset: TimerPreset = {
      id: 'custom',
      title: 'تایمر دلخواه',
      subtitle: `${formatDurationLabel(total)} • ${toPersianDigits(ringDurationSec)} ثانیه زنگ`,
      durationSec: total,
      ringDurationSec,
      urgentThresholdSec,
      tickAlways,
      accent: 'cyan',
    };
    selectPreset(customPreset);
    setShowCustomPanel(false);
  };

  const pickNextQuestion = () => {
    const unasked = questions.filter((q) => !q.asked && q.id !== activeQuestion?.id);
    const pool = unasked.length > 0 ? unasked : questions.filter((q) => q.id !== activeQuestion?.id);
    if (pool.length === 0) return;
    const next = pool[Math.floor(Math.random() * pool.length)];
    setActiveQuestion(next);
  };

  const updateSeatsInArchive = (nextSeats: QuizSeatEntry[]) => {
    setScoreState((prev) => ({
      ...prev,
      currentNight: {
        ...prev.currentNight,
        quizSeats: nextSeats,
        updatedAt: Date.now(),
      },
    }));
  };

  const advanceTurnAndStart = (outcome: 'tick' | 'burn' | 'manual') => {
    soundEngine.unlock();
    clearTimers();
    soundEngine.stopBell();

    if (turnMode && seats.length > 0) {
      if (outcome === 'tick') {
        soundEngine.playSuccess();
        updateSeatsInArchive(
          seats.map((s, i) => (i === safeSeatIdx ? { ...s, ticks: s.ticks + 1 } : s))
        );
      } else if (outcome === 'burn') {
        soundEngine.playFail();
        updateSeatsInArchive(
          seats.map((s, i) => (i === safeSeatIdx ? { ...s, burns: s.burns + 1 } : s))
        );
      }
      setCurrentSeatIdx((safeSeatIdx + 1) % seats.length);
    } else if (outcome === 'tick') {
      soundEngine.playSuccess();
    } else if (outcome === 'burn') {
      soundEngine.playFail();
    }

    if (activeQuestion) {
      markQuestionAsked(activeQuestion.id, true);
    }
    pickNextQuestion();

    setRemainingMs(durationSec * 1000);
    lastTickTimeRef.current = 0;

    if (outcome !== 'manual' && turnMode && autoStartAfterPause && readPauseSec > 0) {
      prepEndTimestampRef.current = performance.now() + readPauseSec * 1000;
      setPrepRemainingMs(readPauseSec * 1000);
      setPhase('prep');
    } else {
      setPhase('idle');
    }
  };

  const progressRatio = useMemo(() => {
    if (durationSec <= 0) return 0;
    return Math.max(0, Math.min(1, remainingMs / (durationSec * 1000)));
  }, [remainingMs, durationSec]);

  const remainingSecondsCeil = Math.ceil(remainingMs / 1000);
  const isUrgentNow =
    phase === 'running' && remainingSecondsCeil > 0 && remainingSecondsCeil <= urgentThresholdSec;

  const cardThemeClass =
    phase === 'ringing'
      ? 'mm-card mm-card-red'
      : phase === 'prep'
      ? 'mm-card mm-card-cyan'
      : isUrgentNow
      ? 'mm-card mm-card-amber'
      : `mm-card mm-card-${activePreset.accent}`;

  return (
    <div className="stack-md">
      {/* Mode Toggle: Free Manual Timer vs Seated Turn Mode */}
      <div className="row-between">
        <div style={{ display: 'flex', gap: 6 }}>
          <button
            type="button"
            className={`mm-chip ${turnMode ? 'active' : ''}`}
            onClick={() => setTurnMode(true)}
          >
            <UserCheck size={13} />
            <span>با نوبت نفرات</span>
          </button>
          <button
            type="button"
            className={`mm-chip ${!turnMode ? 'active' : ''}`}
            onClick={() => setTurnMode(false)}
          >
            <span>تایمر دستی آزاد</span>
          </button>
        </div>

        {turnMode && (
          <button
            type="button"
            className="mm-chip"
            onClick={() => setShowSeatsPanel((v) => !v)}
            style={{ background: showSeatsPanel ? 'var(--amber)' : '#fff' }}
          >
            <Users size={13} />
            <span>چینش صندلی‌ها</span>
          </button>
        )}
      </div>

      {/* Seat Order Manager */}
      {turnMode && showSeatsPanel && (
        <QuizSeatsPanel
          seats={seats}
          teamAName={scoreState.currentNight.teamAName}
          teamBName={scoreState.currentNight.teamBName}
          onChangeSeats={(next) => {
            updateSeatsInArchive(next);
            setCurrentSeatIdx(0);
          }}
          onClose={() => setShowSeatsPanel(false)}
        />
      )}

      {/* Active Seated Player Card (only in turnMode) */}
      {turnMode && currentSeat && (
        <section
          className="mm-card"
          style={{
            padding: '10px 12px',
            background: currentSeat.team === 'a' ? 'var(--cyan-soft)' : 'var(--pink-soft)',
            borderColor: currentSeat.team === 'a' ? 'var(--cyan)' : 'var(--pink)',
          }}
        >
          <div className="row-between">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span
                style={{
                  background: currentSeat.team === 'a' ? 'var(--cyan)' : 'var(--pink)',
                  color: '#fff',
                  borderRadius: 10,
                  padding: '4px 10px',
                  fontSize: 12,
                  fontWeight: 900,
                }}
              >
                نوبت صندلی {toPersianDigits(safeSeatIdx + 1)}
              </span>
              <div>
                <div style={{ fontWeight: 900, fontSize: 15 }}>
                  {currentSeat.name}{' '}
                  <span style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                    ({currentSeat.team === 'a' ? scoreState.currentNight.teamAName : scoreState.currentNight.teamBName})
                  </span>
                </div>
                <div style={{ fontSize: 11, color: 'var(--ink-muted)' }}>
                  ثبت‌شده در بایگانی: ✓ {toPersianDigits(currentSeat.ticks)} • ✕ {toPersianDigits(currentSeat.burns)}
                </div>
              </div>
            </div>

            {nextSeat && (
              <div style={{ textAlign: 'left', fontSize: 11, color: 'var(--ink-muted)' }}>
                <div>نفر بعدی:</div>
                <strong>{nextSeat.name}</strong>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Preset Quick Bar */}
      <div className="scroll-x" aria-label="حالت‌های آماده تایمر">
        {TIMER_PRESETS.map((preset) => {
          const isCurrent = activePreset.id === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              className={`mm-chip ${isCurrent ? 'active' : ''}`}
              onClick={() => selectPreset(preset, true)}
            >
              <span>{preset.title}</span>
              <span style={{ opacity: 0.78 }}>
                ({preset.randomRangeSec ? 'مخفی' : formatDurationLabel(preset.durationSec)})
              </span>
            </button>
          );
        })}
      </div>

      {/* Main Timer Card */}
      <section className={cardThemeClass} style={{ textAlign: 'center', padding: '16px' }}>
        <div className="row-between" style={{ marginBottom: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {phase === 'ringing' ? <BellMotif size={28} /> : <HourglassMotif size={26} />}
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontWeight: 900, fontSize: 15 }}>{activePreset.title}</div>
              <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>{activePreset.subtitle}</div>
            </div>
          </div>

          <button
            type="button"
            className="mm-chip"
            onClick={() => setShowCustomPanel((v) => !v)}
            style={{ background: showCustomPanel ? 'var(--cyan)' : '#fff', color: showCustomPanel ? '#fff' : 'var(--ink)' }}
          >
            <SlidersHorizontal size={14} />
            <span>تنظیمات</span>
          </button>
        </div>

        {/* Big Countdown Ring / Dial */}
        <div
          className={phase === 'ringing' ? 'animate-bell' : isUrgentNow ? 'animate-urgent' : ''}
          style={{
            margin: '8px auto 14px',
            width: 196,
            height: 196,
            borderRadius: '50%',
            background: '#ffffff',
            border: '4px solid var(--ink)',
            boxShadow: '0 6px 0 var(--ink)',
            position: 'relative',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
          }}
        >
          <svg
            width="196"
            height="196"
            viewBox="0 0 196 196"
            style={{ position: 'absolute', inset: 0, transform: 'rotate(-90deg)' }}
            aria-hidden="true"
          >
            <circle cx="98" cy="98" r="85" fill="none" stroke="#F1ECE0" strokeWidth="10" />
            <circle
              cx="98"
              cy="98"
              r="85"
              fill="none"
              stroke={
                phase === 'ringing'
                  ? '#D9381E'
                  : phase === 'prep'
                  ? '#16A3D8'
                  : isUrgentNow
                  ? '#F5A623'
                  : activePreset.accent === 'pink'
                  ? '#EA1D75'
                  : '#8E24AA'
              }
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={2 * Math.PI * 85}
              strokeDashoffset={(1 - progressRatio) * 2 * Math.PI * 85}
            />
          </svg>

          <div style={{ position: 'relative', zIndex: 2 }}>
            {phase === 'ringing' ? (
              <>
                <div className="font-display" style={{ fontSize: 32, color: 'var(--red)', lineHeight: 1.1 }}>
                  زنگ پایان!
                </div>
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--ink-muted)', marginTop: 4 }}>
                  بعد از {toPersianDigits(ringDurationSec)} ثانیه ساکت می‌شود...
                </div>
              </>
            ) : phase === 'prep' ? (
              <>
                <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--cyan)' }}>
                  مکث خواندن سوال
                </div>
                <div className="font-display" style={{ fontSize: 64, color: 'var(--cyan)', lineHeight: 1 }}>
                  {formatSecondsDisplay(prepRemainingMs / 1000)}
                </div>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--ink-muted)' }}>
                  سپس تایمر خودکار شروع می‌شود
                </div>
              </>
            ) : hideRemaining && phase === 'running' ? (
              <>
                <div className="font-display" style={{ fontSize: 32, color: 'var(--amber)' }}>
                  بمب فعاله!
                </div>
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--ink-muted)', marginTop: 4 }}>
                  زمان مخفی دست داور
                </div>
              </>
            ) : (
              <>
                <div
                  className="font-display"
                  style={{
                    fontSize: durationSec >= 60 ? 48 : 70,
                    lineHeight: 1,
                    color: isUrgentNow ? 'var(--red)' : 'var(--ink)',
                  }}
                >
                  {formatSecondsDisplay(remainingMs / 1000)}
                </div>
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--ink-muted)', marginTop: 4 }}>
                  {phase === 'idle'
                    ? 'آماده شروع'
                    : phase === 'paused'
                    ? 'متوقف شده'
                    : isUrgentNow
                    ? 'تیک‌تیک سریع!'
                    : 'در حال شمارش...'}
                </div>
              </>
            )}
          </div>
        </div>

        {activePreset.randomRangeSec && (
          <div style={{ marginBottom: 12 }}>
            <button
              type="button"
              className="mm-btn mm-btn-amber"
              onClick={handleRandomizeBomb}
              style={{ padding: '8px 14px', fontSize: 13 }}
            >
              <Shuffle size={16} />
              <span>قرعه‌کشی زمان تصادفی جدید</span>
            </button>
          </div>
        )}

        {/* Primary Manual Controls: Start / Stop / Reset */}
        <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr 1fr', gap: 10 }}>
          <button
            type="button"
            className="mm-btn mm-btn-mint"
            onClick={handleStart}
            disabled={phase === 'running'}
            style={{ padding: '13px 10px', fontSize: 15 }}
          >
            <Play size={19} fill="currentColor" />
            <span>{phase === 'paused' ? 'ادامه' : phase === 'prep' ? 'شروع الان' : 'شروع'}</span>
          </button>

          <button
            type="button"
            className="mm-btn mm-btn-amber"
            onClick={handleStop}
            disabled={phase !== 'running' && phase !== 'ringing' && phase !== 'prep'}
            style={{ padding: '13px 10px', fontSize: 15 }}
          >
            <Square size={17} fill="currentColor" />
            <span>توقف</span>
          </button>

          <button
            type="button"
            className="mm-btn mm-btn-white"
            onClick={handleReset}
            style={{ padding: '13px 10px', fontSize: 15 }}
          >
            <RotateCcw size={17} />
            <span>ریست</span>
          </button>
        </div>

        {/* Sound tests */}
        <div style={{ marginTop: 10, display: 'flex', justifyContent: 'center', gap: 8 }}>
          <button
            type="button"
            className="mm-chip"
            onClick={() => soundEngine.playTickPreview()}
          >
            <Volume2 size={13} />
            <span>تست تیک‌تیک سریع</span>
          </button>
          <button
            type="button"
            className="mm-chip"
            onClick={() => {
              soundEngine.unlock();
              soundEngine.playBell(1000);
            }}
          >
            <Volume2 size={13} />
            <span>تست زنگ</span>
          </button>
        </div>
      </section>

      {/* Custom Timer Settings Panel */}
      {showCustomPanel && (
        <section className="mm-card mm-card-cyan stack-md">
          <div style={{ fontWeight: 900, fontSize: 15 }}>تنظیم دلخواه تایمر، مکث و صدا</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 700, display: 'block', marginBottom: 4 }}>
                دقیقه
              </label>
              <input
                type="number"
                min={0}
                max={60}
                className="mm-input"
                value={customMinutes}
                onChange={(e) => setCustomMinutes(Math.max(0, Number(e.target.value) || 0))}
              />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 700, display: 'block', marginBottom: 4 }}>
                ثانیه
              </label>
              <input
                type="number"
                min={0}
                max={59}
                className="mm-input"
                value={customSeconds}
                onChange={(e) =>
                  setCustomSeconds(Math.min(59, Math.max(0, Number(e.target.value) || 0)))
                }
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
            <div>
              <label style={{ fontSize: 11, fontWeight: 700, display: 'block', marginBottom: 4 }}>
                زنگ پایان (ثانیه)
              </label>
              <input
                type="number"
                min={1}
                max={10}
                className="mm-input"
                value={ringDurationSec}
                onChange={(e) =>
                  setRingDurationSec(Math.min(10, Math.max(1, Number(e.target.value) || 2)))
                }
              />
            </div>
            <div>
              <label style={{ fontSize: 11, fontWeight: 700, display: 'block', marginBottom: 4 }}>
                شروع تند (ثانیه آخر)
              </label>
              <input
                type="number"
                min={1}
                max={30}
                className="mm-input"
                value={urgentThresholdSec}
                onChange={(e) =>
                  setUrgentThresholdSec(Math.min(30, Math.max(1, Number(e.target.value) || 2)))
                }
              />
            </div>
            <div>
              <label style={{ fontSize: 11, fontWeight: 700, display: 'block', marginBottom: 4 }}>
                مکث خواندن سوال
              </label>
              <input
                type="number"
                min={0}
                max={10}
                className="mm-input"
                value={readPauseSec}
                onChange={(e) =>
                  setReadPauseSec(Math.min(10, Math.max(0, Number(e.target.value) || 0)))
                }
              />
            </div>
          </div>

          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 700 }}>
            <input
              type="checkbox"
              checked={tickAlways}
              onChange={(e) => setTickAlways(e.target.checked)}
            />
            <span>صدای تیک‌تیک در کل مدت تایمر پخش شود</span>
          </label>

          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 700 }}>
            <input
              type="checkbox"
              checked={fastTick}
              onChange={(e) => setFastTick(e.target.checked)}
            />
            <span>سرعت تیک‌تیک تند و پشت‌سرهم (تیک‌تاک سریع)</span>
          </label>

          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 700 }}>
            <input
              type="checkbox"
              checked={autoStartAfterPause}
              onChange={(e) => setAutoStartAfterPause(e.target.checked)}
            />
            <span>بعد از زدن «۳ تا رو گفت»، مکث {toPersianDigits(readPauseSec)} ثانیه و شروع خودکار تایمر</span>
          </label>

          <button
            type="button"
            className="mm-btn mm-btn-cyan"
            style={{ padding: '11px 14px', fontSize: 14 }}
            onClick={applyCustomTimer}
          >
            اعمال تایمر دلخواه
          </button>
        </section>
      )}

      {/* Integrated Live 3-Choice Question Card */}
      <section className="mm-card mm-card-purple stack-sm">
        <div className="row-between">
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 900, fontSize: 14 }}>
            <Sparkles size={17} color="#8E24AA" />
            <span>کارت سوال فعال (سوالات سه‌جوابی)</span>
          </div>

          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className="mm-chip"
              onClick={() => setShowAnswers((s) => !s)}
            >
              {showAnswers ? <EyeOff size={14} /> : <Eye size={14} />}
              <span>{showAnswers ? 'مخفی' : 'نمایش'}</span>
            </button>
            <button type="button" className="mm-chip active" onClick={pickNextQuestion}>
              <SkipForward size={14} />
              <span>تعویض سوال</span>
            </button>
          </div>
        </div>

        {activeQuestion ? (
          <div className="stack-sm" style={{ marginTop: 4 }}>
            <div style={{ fontWeight: 800, fontSize: 16, lineHeight: 1.55 }}>
              {activeQuestion.prompt}
            </div>

            {showAnswers && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
                {activeQuestion.answers.map((ans, idx) => {
                  const isCorrectHighlight =
                    activeQuestion.correctIndex === null || activeQuestion.correctIndex === idx;
                  return (
                    <div
                      key={idx}
                      style={{
                        background: isCorrectHighlight ? '#fff' : '#f8fafc',
                        border: `2px solid ${isCorrectHighlight ? 'var(--purple)' : '#cbd5e1'}`,
                        borderRadius: 12,
                        padding: '7px 5px',
                        textAlign: 'center',
                        fontSize: 12,
                        fontWeight: 700,
                      }}
                    >
                      {toPersianDigits(idx + 1)}. {ans}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Action buttons for Turn Mode vs Manual */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 4 }}>
              <button
                type="button"
                className="mm-btn mm-btn-mint"
                style={{ padding: '10px 8px', fontSize: 13 }}
                onClick={() => advanceTurnAndStart('tick')}
              >
                <CheckCircle2 size={16} />
                <span>
                  {turnMode
                    ? `۳ تا رو گفت (تیک + ${readPauseSec}ث مکث)`
                    : 'تیک + سوال بعدی + ریست'}
                </span>
              </button>

              <button
                type="button"
                className="mm-btn mm-btn-red"
                style={{ padding: '10px 8px', fontSize: 13 }}
                onClick={() => advanceTurnAndStart('burn')}
              >
                <XCircle size={16} />
                <span>{turnMode ? 'نوبت سوخت (نفر بعدی)' : 'رد + سوال بعدی'}</span>
              </button>
            </div>

            {turnMode && (
              <button
                type="button"
                className="mm-btn mm-btn-white"
                style={{ padding: '8px 10px', fontSize: 12 }}
                onClick={() => advanceTurnAndStart('manual')}
              >
                <RotateCcw size={14} />
                <span>رفتن به نفر بعدی و ریست دستی تایمر (بدون شروع خودکار)</span>
              </button>
            )}
          </div>
        ) : (
          <div style={{ fontSize: 13, color: 'var(--ink-muted)', padding: '6px 0' }}>
            هنوز سوالی انتخاب نشده است. روی «تعویض سوال» بزنید یا از تب «سوالات» انتخاب کنید.
          </div>
        )}
      </section>
    </div>
  );
};
