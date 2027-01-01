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
  SkipForward,
  Volume2,
  Sparkles,
} from 'lucide-react';
import type { AppContextValue, TimerPreset } from '../../core/types';
import { formatDurationLabel, formatSecondsDisplay, toPersianDigits } from '../../core/persian';
import { soundEngine } from '../../core/soundEngine';
import { BellMotif, HourglassMotif } from '../../components/MotifArt';
import { TIMER_PRESETS } from './timerPresets';

type TimerPhase = 'idle' | 'running' | 'paused' | 'ringing';

export const TimerFeature: React.FC<{ ctx: AppContextValue }> = ({ ctx }) => {
  const {
    activePreset,
    selectPreset,
    activeQuestion,
    setActiveQuestion,
    questions,
    markQuestionAsked,
  } = ctx;

  const [durationSec, setDurationSec] = useState<number>(activePreset.durationSec);
  const [ringDurationSec, setRingDurationSec] = useState<number>(activePreset.ringDurationSec);
  const [urgentThresholdSec, setUrgentThresholdSec] = useState<number>(
    activePreset.urgentThresholdSec
  );
  const [tickAlways, setTickAlways] = useState<boolean>(activePreset.tickAlways);
  const [hideRemaining, setHideRemaining] = useState<boolean>(Boolean(activePreset.hideRemaining));

  const [phase, setPhase] = useState<TimerPhase>('idle');
  const [remainingMs, setRemainingMs] = useState<number>(activePreset.durationSec * 1000);
  const [showCustomPanel, setShowCustomPanel] = useState(false);
  const [customMinutes, setCustomMinutes] = useState(0);
  const [customSeconds, setCustomSeconds] = useState(5);
  const [showAnswers, setShowAnswers] = useState(true);

  const endTimestampRef = useRef<number>(0);
  const lastSecondTickRef = useRef<number>(-1);
  const tockToggleRef = useRef<boolean>(false);
  const ringTimeoutRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);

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

  // Sync whenever external preset changes (e.g. from Games tab)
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
    lastSecondTickRef.current = -1;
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
      lastSecondTickRef.current = -1;
      ringTimeoutRef.current = null;
    }, ringMs);
  };

  useEffect(() => {
    if (phase !== 'running') return;

    const loop = () => {
      const now = performance.now();
      const leftMs = Math.max(0, endTimestampRef.current - now);
      setRemainingMs(leftMs);

      const ceilSec = Math.ceil(leftMs / 1000);
      if (ceilSec > 0 && ceilSec !== lastSecondTickRef.current) {
        lastSecondTickRef.current = ceilSec;
        const isUrgent = ceilSec <= urgentThresholdSec;
        if (tickAlways || isUrgent) {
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
  }, [phase, tickAlways, urgentThresholdSec, ringDurationSec, durationSec]);

  const handleStart = () => {
    soundEngine.unlock();
    if (phase === 'ringing') {
      soundEngine.stopBell();
      clearTimers();
    }

    const startMs = phase === 'paused' ? remainingMs : durationSec * 1000;
    const safeStartMs = startMs > 0 ? startMs : durationSec * 1000;

    endTimestampRef.current = performance.now() + safeStartMs;
    const initialCeil = Math.ceil(safeStartMs / 1000);
    lastSecondTickRef.current = initialCeil;

    // Immediate first tick on start so user gets tactile feedback
    const isUrgent = initialCeil <= urgentThresholdSec;
    if (tickAlways || isUrgent) {
      tockToggleRef.current = false;
      soundEngine.playTick(false, isUrgent);
    }

    setRemainingMs(safeStartMs);
    setPhase('running');
  };

  const handleStop = () => {
    clearTimers();
    soundEngine.stopBell();
    if (phase === 'running') {
      setPhase('paused');
    } else if (phase === 'ringing') {
      setPhase('idle');
      setRemainingMs(durationSec * 1000);
      lastSecondTickRef.current = -1;
    }
  };

  const handleReset = () => {
    clearTimers();
    soundEngine.stopBell();
    setPhase('idle');
    setRemainingMs(durationSec * 1000);
    lastSecondTickRef.current = -1;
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
    lastSecondTickRef.current = -1;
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
      : isUrgentNow
      ? 'mm-card mm-card-amber'
      : `mm-card mm-card-${activePreset.accent}`;

  return (
    <div className="stack-md">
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
      <section className={cardThemeClass} style={{ textAlign: 'center', padding: '18px 16px' }}>
        <div className="row-between" style={{ marginBottom: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {phase === 'ringing' ? <BellMotif size={30} /> : <HourglassMotif size={28} />}
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontWeight: 900, fontSize: 16 }}>{activePreset.title}</div>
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
            margin: '10px auto 14px',
            width: 210,
            height: 210,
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
          {/* Progress arc background */}
          <svg
            width="210"
            height="210"
            viewBox="0 0 210 210"
            style={{ position: 'absolute', inset: 0, transform: 'rotate(-90deg)' }}
            aria-hidden="true"
          >
            <circle cx="105" cy="105" r="92" fill="none" stroke="#F1ECE0" strokeWidth="10" />
            <circle
              cx="105"
              cy="105"
              r="92"
              fill="none"
              stroke={
                phase === 'ringing'
                  ? '#D9381E'
                  : isUrgentNow
                  ? '#F5A623'
                  : activePreset.accent === 'pink'
                  ? '#EA1D75'
                  : '#8E24AA'
              }
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={2 * Math.PI * 92}
              strokeDashoffset={(1 - progressRatio) * 2 * Math.PI * 92}
              style={{ transition: phase === 'running' ? 'none' : 'stroke-dashoffset 0.2s ease' }}
            />
          </svg>

          <div style={{ position: 'relative', zIndex: 2 }}>
            {phase === 'ringing' ? (
              <>
                <div className="font-display" style={{ fontSize: 34, color: 'var(--red)', lineHeight: 1.1 }}>
                  زنگ پایان!
                </div>
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--ink-muted)', marginTop: 4 }}>
                  بعد از {toPersianDigits(ringDurationSec)} ثانیه ساکت می‌شود...
                </div>
              </>
            ) : hideRemaining && phase === 'running' ? (
              <>
                <div className="font-display" style={{ fontSize: 34, color: 'var(--amber)' }}>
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
                    fontSize: durationSec >= 60 ? 52 : 74,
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
                    ? 'ثانیه‌های پایانی!'
                    : 'در حال شمارش...'}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Doar Randomize button if bomb preset */}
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

        {/* Primary Controls: Start / Stop / Reset */}
        <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr 1fr', gap: 10 }}>
          <button
            type="button"
            className="mm-btn mm-btn-mint"
            onClick={handleStart}
            disabled={phase === 'running'}
            style={{ padding: '14px 10px', fontSize: 16 }}
          >
            <Play size={20} fill="currentColor" />
            <span>{phase === 'paused' ? 'ادامه' : 'شروع'}</span>
          </button>

          <button
            type="button"
            className="mm-btn mm-btn-amber"
            onClick={handleStop}
            disabled={phase !== 'running' && phase !== 'ringing'}
            style={{ padding: '14px 10px', fontSize: 15 }}
          >
            <Square size={18} fill="currentColor" />
            <span>توقف</span>
          </button>

          <button
            type="button"
            className="mm-btn mm-btn-white"
            onClick={handleReset}
            style={{ padding: '14px 10px', fontSize: 15 }}
          >
            <RotateCcw size={18} />
            <span>ریست</span>
          </button>
        </div>

        {/* Quick sound test */}
        <div style={{ marginTop: 10, display: 'flex', justifyContent: 'center', gap: 8 }}>
          <button
            type="button"
            className="mm-chip"
            onClick={() => {
              soundEngine.unlock();
              soundEngine.playTick(false, false);
            }}
          >
            <Volume2 size={13} />
            <span>تست تیک‌تیک</span>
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
          <div style={{ fontWeight: 900, fontSize: 15 }}>تنظیم دلخواه تایمر و صدا</div>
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

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 700, display: 'block', marginBottom: 4 }}>
                مدت صدای زنگ (ثانیه)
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
              <label style={{ fontSize: 12, fontWeight: 700, display: 'block', marginBottom: 4 }}>
                تیک‌تیک سریع از چند ثانیه آخر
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
          </div>

          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 700 }}>
            <input
              type="checkbox"
              checked={tickAlways}
              onChange={(e) => setTickAlways(e.target.checked)}
            />
            <span>صدای تیک‌تیک در کل مدت تایمر پخش شود (اگر خاموش باشد فقط در ثانیه‌های پایانی می‌زند)</span>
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

      {/* Integrated Live 3-Choice Question Card for Game 3 */}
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
              title="نمایش یا مخفی کردن جواب‌ها"
            >
              {showAnswers ? <EyeOff size={14} /> : <Eye size={14} />}
              <span>{showAnswers ? 'مخفی' : 'نمایش'}</span>
            </button>
            <button type="button" className="mm-chip active" onClick={pickNextQuestion}>
              <SkipForward size={14} />
              <span>سوال بعدی</span>
            </button>
          </div>
        </div>

        {activeQuestion ? (
          <div className="stack-sm" style={{ marginTop: 4 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span className="mm-chip" style={{ fontSize: 11, padding: '2px 8px' }}>
                {activeQuestion.category}
              </span>
              {activeQuestion.asked && (
                <span
                  className="mm-chip"
                  style={{
                    fontSize: 11,
                    padding: '2px 8px',
                    background: 'var(--mint-soft)',
                    borderColor: 'var(--mint)',
                  }}
                >
                  پرسیده شد ✓
                </span>
              )}
            </div>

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
                        padding: '8px 6px',
                        textAlign: 'center',
                        fontSize: 13,
                        fontWeight: 700,
                      }}
                    >
                      {toPersianDigits(idx + 1)}. {ans}
                    </div>
                  );
                })}
              </div>
            )}

            <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
              <button
                type="button"
                className="mm-btn mm-btn-purple"
                style={{ flex: 1, padding: '9px 10px', fontSize: 13 }}
                onClick={() => {
                  soundEngine.unlock();
                  soundEngine.playSuccess();
                  markQuestionAsked(activeQuestion.id, true);
                  handleReset();
                  pickNextQuestion();
                }}
              >
                <CheckCircle2 size={16} />
                <span>ثبت تیک + سوال بعدی + ریست</span>
              </button>
            </div>
          </div>
        ) : (
          <div style={{ fontSize: 13, color: 'var(--ink-muted)', padding: '6px 0' }}>
            هنوز سوالی انتخاب نشده است. روی «سوال بعدی» بزنید یا از تب «بایگانی سوالات» انتخاب کنید.
          </div>
        )}
      </section>
    </div>
  );
};
