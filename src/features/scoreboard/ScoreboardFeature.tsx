import React, { useState } from 'react';
import {
  Plus,
  Minus,
  RotateCcw,
  AlertTriangle,
  Archive,
  Calendar,
  Copy,
  Check,
  Trash2,
  FolderOpen,
  Sparkles,
  Award,
} from 'lucide-react';
import type { AppContextValue, NightRecord } from '../../core/types';
import { toPersianDigits } from '../../core/persian';
import {
  MAIN_GAME_ROWS,
  computeNightTotals,
  createEmptyNightRecord,
  getTodayPersianDate,
} from './scoreHelpers';

type ScoreSubTab = 'main' | 'quiz' | 'doar' | 'archive';

export const ScoreboardFeature: React.FC<{ ctx: AppContextValue }> = ({ ctx }) => {
  const { scoreState, setScoreState } = ctx;
  const night = scoreState.currentNight;
  const totals = computeNightTotals(night);

  const [subTab, setSubTab] = useState<ScoreSubTab>('main');
  const [copiedId, setCopiedId] = useState<string>('');
  const [feedbackMsg, setFeedbackMsg] = useState<string>('');

  const showToast = (msg: string) => {
    setFeedbackMsg(msg);
    window.setTimeout(() => setFeedbackMsg(''), 2200);
  };

  const updateNight = (updater: (prev: NightRecord) => NightRecord) => {
    setScoreState((prev) => ({
      ...prev,
      currentNight: { ...updater(prev.currentNight), updatedAt: Date.now() },
    }));
  };

  const adjustGameScore = (gameId: string, team: 'a' | 'b', delta: number, max: number) => {
    updateNight((n) => {
      const curr = n.gameScores[gameId] ?? { a: 0, b: 0 };
      const nextVal = Math.max(0, Math.min(max, curr[team] + delta));
      return {
        ...n,
        gameScores: { ...n.gameScores, [gameId]: { ...curr, [team]: nextVal } },
      };
    });
  };

  const setExactGameScore = (gameId: string, a: number, b: number) => {
    updateNight((n) => ({
      ...n,
      gameScores: { ...n.gameScores, [gameId]: { a, b } },
    }));
  };

  const adjustCard = (kind: 'yellowCards' | 'redCards', team: 'a' | 'b', delta: number) => {
    updateNight((n) => ({
      ...n,
      [kind]: {
        ...n[kind],
        [team]: Math.max(0, (n[kind]?.[team] ?? 0) + delta),
      },
    }));
  };

  const adjustQuizSeat = (idx: number, field: 'ticks' | 'burns', delta: number) => {
    updateNight((n) => {
      const nextSeats = n.quizSeats.map((s, i) =>
        i === idx ? { ...s, [field]: Math.max(0, s[field] + delta) } : s
      );
      return { ...n, quizSeats: nextSeats };
    });
  };

  const renameQuizSeat = (idx: number, name: string) => {
    updateNight((n) => ({
      ...n,
      quizSeats: n.quizSeats.map((s, i) => (i === idx ? { ...s, name } : s)),
    }));
  };

  const toggleQuizSeatTeam = (idx: number) => {
    updateNight((n) => ({
      ...n,
      quizSeats: n.quizSeats.map((s, i) =>
        i === idx ? { ...s, team: s.team === 'a' ? 'b' : 'a' } : s
      ),
    }));
  };

  const applyQuizResultToMain = () => {
    if (totals.quizTicksA > totals.quizTicksB) {
      setExactGameScore('g3', 40, 0);
      showToast(`۴۰ امتیاز بازی سوم به ${night.teamAName} داده شد`);
    } else if (totals.quizTicksB > totals.quizTicksA) {
      setExactGameScore('g3', 0, 40);
      showToast(`۴۰ امتیاز بازی سوم به ${night.teamBName} داده شد`);
    } else {
      setExactGameScore('g3', 20, 20);
      showToast('امتیاز مساوی ۲۰–۲۰ ثبت شد');
    }
  };

  const adjustDoarPair = (pairId: string, deltaWords: number) => {
    updateNight((n) => ({
      ...n,
      doarPairs: n.doarPairs.map((p) =>
        p.id === pairId ? { ...p, words: Math.max(0, p.words + deltaWords) } : p
      ),
    }));
  };

  const toggleDoarBonus = (pairId: string) => {
    updateNight((n) => ({
      ...n,
      doarPairs: n.doarPairs.map((p) =>
        p.id === pairId ? { ...p, roundWinBonus: !p.roundWinBonus } : p
      ),
    }));
  };

  const renameDoarPair = (pairId: string, pairName: string) => {
    updateNight((n) => ({
      ...n,
      doarPairs: n.doarPairs.map((p) => (p.id === pairId ? { ...p, pairName } : p)),
    }));
  };

  const saveSnapshotToArchive = (startFreshAfter: boolean) => {
    const snapshot: NightRecord = JSON.parse(JSON.stringify(night));
    snapshot.updatedAt = Date.now();
    setScoreState((prev) => {
      const exists = prev.archivedNights.some((a) => a.id === snapshot.id);
      const nextArchived = exists
        ? prev.archivedNights.map((a) => (a.id === snapshot.id ? snapshot : a))
        : [snapshot, ...prev.archivedNights];
      const nextCurrent = startFreshAfter
        ? createEmptyNightRecord(nextArchived.length + 1)
        : prev.currentNight;
      return {
        currentNight: nextCurrent,
        archivedNights: nextArchived,
      };
    });
    showToast(
      startFreshAfter
        ? 'شب فعلی در بایگانی ذخیره شد و یک شب جدید آماده شد'
        : 'نتیجه این شب در بایگانی ذخیره شد'
    );
  };

  const loadArchivedNight = (item: NightRecord) => {
    const copy: NightRecord = JSON.parse(JSON.stringify(item));
    setScoreState((prev) => ({
      ...prev,
      currentNight: copy,
    }));
    setSubTab('main');
    showToast(`«${item.title}» برای مشاهده و ویرایش بارگذاری شد`);
  };

  const deleteArchivedNight = (id: string) => {
    setScoreState((prev) => ({
      ...prev,
      archivedNights: prev.archivedNights.filter((a) => a.id !== id),
    }));
  };

  const copyNightReport = async (target: NightRecord) => {
    const t = computeNightTotals(target);
    const winner =
      t.netA > t.netB
        ? target.teamAName
        : t.netB > t.netA
        ? target.teamBName
        : 'مساوی';
    const text = [
      `🏆 ${target.title} (${target.dateText})`,
      `${target.teamAName}: ${toPersianDigits(t.netA)} امتیاز (بازی‌ها ${toPersianDigits(t.mainA)} + دُور ${toPersianDigits(t.doarA)} − جریمه زرد ${toPersianDigits(t.penaltyA)})`,
      `${target.teamBName}: ${toPersianDigits(t.netB)} امتیاز (بازی‌ها ${toPersianDigits(t.mainB)} + دُور ${toPersianDigits(t.doarB)} − جریمه زرد ${toPersianDigits(t.penaltyB)})`,
      `کارت قرمز: ${target.teamAName} (${toPersianDigits(target.redCards?.a ?? 0)}) | ${target.teamBName} (${toPersianDigits(target.redCards?.b ?? 0)})`,
      `نتیجه نهایی: ${winner}`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(target.id);
      window.setTimeout(() => setCopiedId(''), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const leaderLabel =
    totals.netA > totals.netB
      ? `پیشرو: ${night.teamAName}`
      : totals.netB > totals.netA
      ? `پیشرو: ${night.teamBName}`
      : 'مساوی تا این لحظه';

  return (
    <div className="stack-md">
      {/* Live Scoreboard Hero Card */}
      <section className="mm-card mm-card-cyan stack-sm">
        <div className="row-between">
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flex: 1 }}>
            <input
              type="text"
              className="mm-input"
              style={{ padding: '6px 10px', fontSize: 13, fontWeight: 800 }}
              value={night.title}
              onChange={(e) => updateNight((n) => ({ ...n, title: e.target.value }))}
              aria-label="نام شب مسابقه"
            />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 4, width: 120 }}>
            <Calendar size={14} color="#16A3D8" />
            <input
              type="text"
              className="mm-input"
              style={{ padding: '6px 8px', fontSize: 12, textAlign: 'center' }}
              value={night.dateText}
              onChange={(e) => updateNight((n) => ({ ...n, dateText: e.target.value }))}
              aria-label="تاریخ"
            />
          </div>
        </div>

        {/* Team A vs Team B Score Banner */}
        <div
          style={{
            background: 'var(--dark)',
            color: '#fff',
            borderRadius: 18,
            padding: '12px',
            display: 'grid',
            gridTemplateColumns: '1fr auto 1fr',
            alignItems: 'center',
            gap: 8,
            textAlign: 'center',
          }}
        >
          <div>
            <input
              type="text"
              value={night.teamAName}
              onChange={(e) => updateNight((n) => ({ ...n, teamAName: e.target.value }))}
              style={{
                width: '100%',
                background: 'rgba(255,255,255,0.12)',
                border: '1px solid rgba(255,255,255,0.2)',
                borderRadius: 10,
                color: '#fff',
                textAlign: 'center',
                padding: '4px 6px',
                fontFamily: 'inherit',
                fontWeight: 800,
                fontSize: 13,
              }}
            />
            <div className="font-display" style={{ fontSize: 40, color: '#38BDF8', lineHeight: 1.15 }}>
              {toPersianDigits(totals.netA)}
            </div>
            <div style={{ fontSize: 10, color: '#cbd5e1' }}>
              بازی {toPersianDigits(totals.mainA)} + دُور {toPersianDigits(totals.doarA)} − زرد{' '}
              {toPersianDigits(totals.penaltyA)}
            </div>
          </div>

          <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--amber)' }}>
            <div>VS</div>
            <div style={{ marginTop: 4 }}>{leaderLabel}</div>
          </div>

          <div>
            <input
              type="text"
              value={night.teamBName}
              onChange={(e) => updateNight((n) => ({ ...n, teamBName: e.target.value }))}
              style={{
                width: '100%',
                background: 'rgba(255,255,255,0.12)',
                border: '1px solid rgba(255,255,255,0.2)',
                borderRadius: 10,
                color: '#fff',
                textAlign: 'center',
                padding: '4px 6px',
                fontFamily: 'inherit',
                fontWeight: 800,
                fontSize: 13,
              }}
            />
            <div className="font-display" style={{ fontSize: 40, color: '#F472B6', lineHeight: 1.15 }}>
              {toPersianDigits(totals.netB)}
            </div>
            <div style={{ fontSize: 10, color: '#cbd5e1' }}>
              بازی {toPersianDigits(totals.mainB)} + دُور {toPersianDigits(totals.doarB)} − زرد{' '}
              {toPersianDigits(totals.penaltyB)}
            </div>
          </div>
        </div>

        {/* Sub-navigation Pills */}
        <div className="scroll-x" style={{ paddingTop: 2 }}>
          {[
            { id: 'main', label: 'امتیاز و کارت‌ها' },
            { id: 'quiz', label: 'تیک بازی ۳' },
            { id: 'doar', label: 'بازی دُور (۶ زوج)' },
            { id: 'archive', label: `بایگانی شب‌ها (${toPersianDigits(scoreState.archivedNights.length)})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`mm-chip ${subTab === tab.id ? 'active' : ''}`}
              onClick={() => setSubTab(tab.id as ScoreSubTab)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {feedbackMsg && (
          <div
            style={{
              background: 'var(--mint-soft)',
              border: '2px solid var(--mint)',
              borderRadius: 12,
              padding: '7px 10px',
              fontSize: 12,
              fontWeight: 800,
              textAlign: 'center',
            }}
          >
            {feedbackMsg}
          </div>
        )}
      </section>

      {/* SUBTAB 1: Main 5 Games (10x Scale) + Yellow/Red Cards */}
      {subTab === 'main' && (
        <>
          <section className="mm-card stack-sm">
            <div className="row-between">
              <div style={{ fontWeight: 900, fontSize: 15 }}>۵ بازی اصلی (مقیاس ۱۰ برابری • سقف ۲۱۰)</div>
              <button
                type="button"
                className="mm-chip"
                onClick={() => saveSnapshotToArchive(false)}
              >
                <Archive size={13} />
                <span>ذخیره شب</span>
              </button>
            </div>

            {MAIN_GAME_ROWS.map((row) => {
              const val = night.gameScores[row.id] ?? { a: 0, b: 0 };
              return (
                <div
                  key={row.id}
                  style={{
                    background: '#fff',
                    border: '2px solid #e2e8f0',
                    borderRadius: 14,
                    padding: '9px 10px',
                  }}
                >
                  <div className="row-between" style={{ marginBottom: 6 }}>
                    <span style={{ fontWeight: 800, fontSize: 13 }}>{row.title}</span>
                    <span className="mm-chip" style={{ fontSize: 11, padding: '1px 8px' }}>
                      سقف {toPersianDigits(row.max)}
                    </span>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    <div
                      className="row-between"
                      style={{ background: 'var(--cyan-soft)', borderRadius: 10, padding: '5px 8px' }}
                    >
                      <button
                        type="button"
                        className="mm-chip"
                        style={{ padding: '3px 7px' }}
                        onClick={() => adjustGameScore(row.id, 'a', -10, row.max)}
                      >
                        -۱۰
                      </button>
                      <strong style={{ fontSize: 16 }}>{toPersianDigits(val.a)}</strong>
                      <button
                        type="button"
                        className="mm-chip"
                        style={{ padding: '3px 7px' }}
                        onClick={() => adjustGameScore(row.id, 'a', row.step, row.max)}
                      >
                        +{toPersianDigits(row.step)}
                      </button>
                    </div>

                    <div
                      className="row-between"
                      style={{ background: 'var(--pink-soft)', borderRadius: 10, padding: '5px 8px' }}
                    >
                      <button
                        type="button"
                        className="mm-chip"
                        style={{ padding: '3px 7px' }}
                        onClick={() => adjustGameScore(row.id, 'b', -10, row.max)}
                      >
                        -۱۰
                      </button>
                      <strong style={{ fontSize: 16 }}>{toPersianDigits(val.b)}</strong>
                      <button
                        type="button"
                        className="mm-chip"
                        style={{ padding: '3px 7px' }}
                        onClick={() => adjustGameScore(row.id, 'b', row.step, row.max)}
                      >
                        +{toPersianDigits(row.step)}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </section>

          {/* Yellow Cards (-2 each) & Red Cards (Round Suspension) */}
          <section className="mm-card mm-card-amber stack-sm">
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 900, fontSize: 15 }}>
              <AlertTriangle size={18} color="#D98200" />
              <span>کارت‌های انضباطی و امتیاز منفی</span>
            </div>

            <div
              style={{
                background: '#fff',
                border: '2px solid #F59E0B',
                borderRadius: 14,
                padding: '9px 10px',
              }}
            >
              <div className="row-between" style={{ marginBottom: 6 }}>
                <span style={{ fontWeight: 800, fontSize: 13 }}>کارت زرد (هر کارت ۲- امتیاز)</span>
                <span style={{ fontSize: 11, color: '#B45309', fontWeight: 700 }}>
                  کسر: {toPersianDigits(totals.penaltyA)}- / {toPersianDigits(totals.penaltyB)}-
                </span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                {(['a', 'b'] as const).map((team) => {
                  const count = night.yellowCards?.[team] ?? 0;
                  return (
                    <div
                      key={team}
                      className="row-between"
                      style={{ background: '#FFFBEB', borderRadius: 10, padding: '5px 8px' }}
                    >
                      <button
                        type="button"
                        className="mm-chip"
                        style={{ padding: 4 }}
                        onClick={() => adjustCard('yellowCards', team, -1)}
                      >
                        <Minus size={14} />
                      </button>
                      <span style={{ fontSize: 13, fontWeight: 800 }}>
                        {toPersianDigits(count)} کارت ({toPersianDigits(count * 2)}-)
                      </span>
                      <button
                        type="button"
                        className="mm-chip"
                        style={{ padding: 4, background: '#FDE68A' }}
                        onClick={() => adjustCard('yellowCards', team, 1)}
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div
              style={{
                background: '#fff',
                border: '2px solid #EF4444',
                borderRadius: 14,
                padding: '9px 10px',
              }}
            >
              <div className="row-between" style={{ marginBottom: 6 }}>
                <span style={{ fontWeight: 800, fontSize: 13 }}>کارت قرمز (محرومیت بازیکن در همان دور)</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                {(['a', 'b'] as const).map((team) => {
                  const count = night.redCards?.[team] ?? 0;
                  return (
                    <div
                      key={team}
                      className="row-between"
                      style={{ background: '#FEF2F2', borderRadius: 10, padding: '5px 8px' }}
                    >
                      <button
                        type="button"
                        className="mm-chip"
                        style={{ padding: 4 }}
                        onClick={() => adjustCard('redCards', team, -1)}
                      >
                        <Minus size={14} />
                      </button>
                      <span style={{ fontSize: 13, fontWeight: 800 }}>
                        {toPersianDigits(count)} کارت قرمز
                      </span>
                      <button
                        type="button"
                        className="mm-chip"
                        style={{ padding: 4, background: '#FECACA' }}
                        onClick={() => adjustCard('redCards', team, 1)}
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        </>
      )}

      {/* SUBTAB 2: Game 3 Alternating 12-Seat Tick Counter */}
      {subTab === 'quiz' && (
        <section className="mm-card mm-card-purple stack-sm">
          <div className="row-between">
            <div>
              <div style={{ fontWeight: 900, fontSize: 15 }}>تیک‌شماری بازی سوم (۱۲ صندلی یکی‌درمیان)</div>
              <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                {night.teamAName}: {toPersianDigits(totals.quizTicksA)} تیک • {night.teamBName}:{' '}
                {toPersianDigits(totals.quizTicksB)} تیک
              </div>
            </div>
            <button type="button" className="mm-btn mm-btn-purple" style={{ padding: '7px 10px', fontSize: 12 }} onClick={applyQuizResultToMain}>
              <Award size={14} />
              <span>اعمال ۴۰ امتیاز</span>
            </button>
          </div>

          <div className="stack-sm">
            {night.quizSeats.map((seat, idx) => {
              const isTeamA = seat.team ? seat.team === 'a' : idx % 2 === 0;
              return (
                <div
                  key={idx}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'auto 1fr auto auto',
                    alignItems: 'center',
                    gap: 6,
                    background: isTeamA ? 'var(--cyan-soft)' : 'var(--pink-soft)',
                    border: `1.5px solid ${isTeamA ? 'var(--cyan)' : 'var(--pink)'}`,
                    borderRadius: 12,
                    padding: '6px 8px',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => toggleQuizSeatTeam(idx)}
                    title="تغییر تیم الف/ب"
                    style={{
                      background: isTeamA ? 'var(--cyan)' : 'var(--pink)',
                      color: '#fff',
                      border: 'none',
                      borderRadius: 8,
                      padding: '3px 7px',
                      fontSize: 11,
                      fontWeight: 800,
                      fontFamily: 'inherit',
                      cursor: 'pointer',
                    }}
                  >
                    {toPersianDigits(idx + 1)} • {isTeamA ? 'الف' : 'ب'}
                  </button>

                  <input
                    type="text"
                    className="mm-input"
                    style={{ padding: '4px 8px', fontSize: 12 }}
                    value={seat.name}
                    onChange={(e) => renameQuizSeat(idx, e.target.value)}
                  />

                  <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <button
                      type="button"
                      className="mm-chip"
                      style={{ padding: '2px 6px' }}
                      onClick={() => adjustQuizSeat(idx, 'ticks', -1)}
                    >
                      -
                    </button>
                    <span style={{ fontSize: 12, fontWeight: 800, minWidth: 32, textAlign: 'center' }}>
                      ✓ {toPersianDigits(seat.ticks)}
                    </span>
                    <button
                      type="button"
                      className="mm-chip"
                      style={{ padding: '2px 6px', background: '#DCFCE7' }}
                      onClick={() => adjustQuizSeat(idx, 'ticks', 1)}
                    >
                      +
                    </button>
                  </div>

                  <button
                    type="button"
                    className="mm-chip"
                    style={{ padding: '2px 7px', background: '#FEE2E2', fontSize: 11 }}
                    onClick={() => adjustQuizSeat(idx, 'burns', 1)}
                    title="سوختن نوبت"
                  >
                    ✕ {toPersianDigits(seat.burns)}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* SUBTAB 3: Game 7 Doar (6 Pairs in 2 Main Teams) */}
      {subTab === 'doar' && (
        <section className="mm-card mm-card-pink stack-sm">
          <div>
            <div style={{ fontWeight: 900, fontSize: 15 }}>بازی دُور (۶ زوج در قالب ۲ تیم اصلی)</div>
            <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
              هر کلمه درست = ۱۰ امتیاز • برنده هر دور = +۱۰ امتیاز تشویقی • تایم ۴ دقیقه
            </div>
          </div>

          <div
            style={{
              background: '#fff',
              border: '2px solid var(--ink)',
              borderRadius: 12,
              padding: '8px 12px',
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: 13,
              fontWeight: 800,
            }}
          >
            <span>جمع {night.teamAName}: {toPersianDigits(totals.doarA)} امتیاز</span>
            <span>جمع {night.teamBName}: {toPersianDigits(totals.doarB)} امتیاز</span>
          </div>

          {night.doarPairs.map((pair) => {
            const pairScore = pair.words * 10 + (pair.roundWinBonus ? 10 : 0);
            const isTeamA = pair.team === 'a';
            return (
              <div
                key={pair.id}
                style={{
                  background: isTeamA ? 'var(--cyan-soft)' : 'var(--pink-soft)',
                  border: `2px solid ${isTeamA ? 'var(--cyan)' : 'var(--pink)'}`,
                  borderRadius: 14,
                  padding: '8px 10px',
                }}
              >
                <div className="row-between" style={{ marginBottom: 6 }}>
                  <input
                    type="text"
                    className="mm-input"
                    style={{ padding: '4px 8px', fontSize: 13, fontWeight: 800, maxWidth: '62%' }}
                    value={pair.pairName}
                    onChange={(e) => renameDoarPair(pair.id, e.target.value)}
                  />
                  <strong style={{ fontSize: 14 }}>{toPersianDigits(pairScore)} امتیاز</strong>
                </div>

                <div className="row-between">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <button
                      type="button"
                      className="mm-chip"
                      onClick={() => adjustDoarPair(pair.id, -1)}
                    >
                      <Minus size={13} />
                    </button>
                    <span style={{ fontSize: 12, fontWeight: 800 }}>
                      {toPersianDigits(pair.words)} کلمه ({toPersianDigits(pair.words * 10)})
                    </span>
                    <button
                      type="button"
                      className="mm-chip"
                      onClick={() => adjustDoarPair(pair.id, 1)}
                    >
                      <Plus size={13} />
                    </button>
                  </div>

                  <button
                    type="button"
                    className={`mm-chip ${pair.roundWinBonus ? 'active' : ''}`}
                    onClick={() => toggleDoarBonus(pair.id)}
                  >
                    +۱۰ برد دور
                  </button>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* SUBTAB 4: Night-by-Night Archive with Date */}
      {subTab === 'archive' && (
        <section className="mm-card mm-card-mint stack-sm">
          <div style={{ fontWeight: 900, fontSize: 15 }}>بایگانی شب‌های مسابقه (با تاریخ)</div>
          <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
            نتیجه هر شب را با تاریخ و نام دلخواه بایگانی کنید تا هر زمان خواستید ببینید یا شب جدیدی شروع کنید.
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <button
              type="button"
              className="mm-btn mm-btn-mint"
              style={{ padding: '10px 8px', fontSize: 12 }}
              onClick={() => saveSnapshotToArchive(false)}
            >
              <Archive size={15} />
              <span>ذخیره همین شب</span>
            </button>
            <button
              type="button"
              className="mm-btn mm-btn-amber"
              style={{ padding: '10px 8px', fontSize: 12 }}
              onClick={() => saveSnapshotToArchive(true)}
            >
              <Sparkles size={15} />
              <span>ذخیره و شروع شب جدید</span>
            </button>
          </div>

          <button
            type="button"
            className="mm-chip"
            style={{ alignSelf: 'flex-start' }}
            onClick={() => {
              setScoreState((prev) => ({
                ...prev,
                currentNight: {
                  ...createEmptyNightRecord(prev.archivedNights.length + 1),
                  dateText: getTodayPersianDate(),
                },
              }));
              showToast('جدول امتیازها برای شب جدید ریست شد');
            }}
          >
            <RotateCcw size={13} />
            <span>ریست شب فعلی بدون ذخیره</span>
          </button>

          {scoreState.archivedNights.length === 0 ? (
            <div
              style={{
                background: '#fff',
                border: '1.5px dashed var(--mint)',
                borderRadius: 14,
                padding: 18,
                textAlign: 'center',
                fontSize: 13,
                color: 'var(--ink-muted)',
              }}
            >
              هنوز شبی در بایگانی ذخیره نشده است. روی «ذخیره همین شب» بزنید.
            </div>
          ) : (
            <div className="stack-sm">
              {scoreState.archivedNights.map((item) => {
                const t = computeNightTotals(item);
                const winner =
                  t.netA > t.netB
                    ? `برنده: ${item.teamAName}`
                    : t.netB > t.netA
                    ? `برنده: ${item.teamBName}`
                    : 'مساوی';
                return (
                  <article
                    key={item.id}
                    style={{
                      background: '#fff',
                      border: '2px solid var(--ink)',
                      borderRadius: 16,
                      padding: '10px 12px',
                    }}
                  >
                    <div className="row-between" style={{ marginBottom: 6 }}>
                      <div>
                        <strong style={{ fontSize: 14 }}>{item.title}</strong>
                        <div style={{ fontSize: 11, color: 'var(--ink-muted)' }}>
                          تاریخ: {item.dateText} • {winner}
                        </div>
                      </div>
                      <span
                        className="mm-chip"
                        style={{ background: 'var(--amber-soft)', borderColor: 'var(--amber)', fontSize: 12 }}
                      >
                        {toPersianDigits(t.netA)} – {toPersianDigits(t.netB)}
                      </span>
                    </div>

                    <div style={{ fontSize: 11, color: 'var(--ink-muted)', marginBottom: 8 }}>
                      {item.teamAName}: بازی {toPersianDigits(t.mainA)} + دُور {toPersianDigits(t.doarA)} − زرد{' '}
                      {toPersianDigits(t.penaltyA)} | {item.teamBName}: بازی {toPersianDigits(t.mainB)} + دُور{' '}
                      {toPersianDigits(t.doarB)} − زرد {toPersianDigits(t.penaltyB)}
                    </div>

                    <div className="row-wrap">
                      <button
                        type="button"
                        className="mm-chip"
                        onClick={() => loadArchivedNight(item)}
                      >
                        <FolderOpen size={13} />
                        <span>باز کردن / ویرایش</span>
                      </button>
                      <button
                        type="button"
                        className="mm-chip"
                        onClick={() => copyNightReport(item)}
                      >
                        {copiedId === item.id ? <Check size={13} /> : <Copy size={13} />}
                        <span>{copiedId === item.id ? 'کپی شد' : 'کپی گزارش'}</span>
                      </button>
                      <button
                        type="button"
                        className="mm-chip"
                        onClick={() => deleteArchivedNight(item.id)}
                      >
                        <Trash2 size={13} color="#D9381E" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
