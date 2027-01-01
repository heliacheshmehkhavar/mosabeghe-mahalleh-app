import React, { useMemo, useState } from 'react';
import {
  UserPlus,
  Shuffle,
  Trash2,
  Copy,
  Check,
  Users,
  Sparkles,
  ListPlus,
  Edit3,
  Plus,
  Send,
} from 'lucide-react';
import type { AppContextValue, DoarPairEntry } from '../../core/types';
import { loadStorage, saveStorage } from '../../core/storage';
import { toPersianDigits } from '../../core/persian';
import {
  generateTeams,
  type MainTeamDef,
  type PlayerEntry,
  type TeamDistributionMode,
  type TeamGenerationResult,
} from './teamAlgorithm';

const STORAGE_KEY = 'mm_team_maker_v1';

const DEFAULT_MAIN_TEAMS: MainTeamDef[] = [
  { id: 'red', name: 'تیم قرمز', color: '#D9381E', softBg: '#FFF3F0' },
  { id: 'blue', name: 'تیم آبی', color: '#16A3D8', softBg: '#EEFAFF' },
];

const EXTRA_MAIN_TEAM_PALETTE: Array<{ name: string; color: string; softBg: string }> = [
  { name: 'تیم سبز', color: '#209E70', softBg: '#EEFBF5' },
  { name: 'تیم زرد', color: '#D98200', softBg: '#FFF9EC' },
  { name: 'تیم بنفش', color: '#8E24AA', softBg: '#FAF2FC' },
];

const SAMPLE_PLAYERS: Array<{ name: string; mainTeamId: string }> = [
  { name: 'ساسان', mainTeamId: 'red' },
  { name: 'امیر', mainTeamId: 'red' },
  { name: 'مهسا', mainTeamId: 'red' },
  { name: 'پویا', mainTeamId: 'red' },
  { name: 'نازنین', mainTeamId: 'red' },
  { name: 'رضا', mainTeamId: 'red' },
  { name: 'سمیرا', mainTeamId: 'blue' },
  { name: 'کیان', mainTeamId: 'blue' },
  { name: 'نیلوفر', mainTeamId: 'blue' },
  { name: 'آرش', mainTeamId: 'blue' },
  { name: 'سارا', mainTeamId: 'blue' },
  { name: 'حامد', mainTeamId: 'blue' },
];

const SPLIT_PRESETS = [
  { label: '۶ تیم ۲ نفره (بازی دُور)', count: 6, size: 2 },
  { label: '۴ تیم ۳ نفره', count: 4, size: 3 },
  { label: '۳ تیم ۴ نفره', count: 3, size: 4 },
  { label: '۲ تیم ۶ نفره', count: 2, size: 6 },
];

interface PersistedState {
  mainTeams: MainTeamDef[];
  players: PlayerEntry[];
  teamCount: number;
  teamSize: number;
  distributionMode: TeamDistributionMode;
}

const DEFAULT_PERSISTED: PersistedState = {
  mainTeams: DEFAULT_MAIN_TEAMS,
  players: [],
  teamCount: 6,
  teamSize: 2,
  distributionMode: 'same-team',
};

export const TeamMakerFeature: React.FC<{ ctx: AppContextValue }> = ({ ctx }) => {
  const { setScoreState, setActiveTab } = ctx;
  const initial = useMemo(
    () => loadStorage<PersistedState>(STORAGE_KEY, DEFAULT_PERSISTED),
    []
  );

  const [mainTeams, setMainTeams] = useState<MainTeamDef[]>(
    initial.mainTeams?.length >= 2 ? initial.mainTeams : DEFAULT_MAIN_TEAMS
  );
  const [players, setPlayers] = useState<PlayerEntry[]>(initial.players ?? []);
  const [teamCount, setTeamCount] = useState<number>(initial.teamCount ?? 6);
  const [teamSize, setTeamSize] = useState<number>(initial.teamSize ?? 2);
  const [distributionMode, setDistributionMode] = useState<TeamDistributionMode>(
    initial.distributionMode ?? 'same-team'
  );

  const [newPlayerName, setNewPlayerName] = useState('');
  const [selectedMainTeamId, setSelectedMainTeamId] = useState<string>(
    (initial.mainTeams?.[0] ?? DEFAULT_MAIN_TEAMS[0]).id
  );
  const [showBulkAdd, setShowBulkAdd] = useState(false);
  const [bulkText, setBulkText] = useState('');
  const [editingTeams, setEditingTeams] = useState(false);
  const [result, setResult] = useState<TeamGenerationResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [sentToDoar, setSentToDoar] = useState(false);

  const persist = (next: Partial<PersistedState>) => {
    saveStorage(STORAGE_KEY, {
      mainTeams,
      players,
      teamCount,
      teamSize,
      distributionMode,
      ...next,
    });
  };

  const mainTeamMap = useMemo(() => {
    const map = new Map<string, MainTeamDef>();
    mainTeams.forEach((mt) => map.set(mt.id, mt));
    return map;
  }, [mainTeams]);

  const handleAddPlayer = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newPlayerName.trim();
    if (!trimmed) return;

    const entry: PlayerEntry = {
      id: `p-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: trimmed,
      mainTeamId: selectedMainTeamId,
    };
    const nextPlayers = [...players, entry];
    setPlayers(nextPlayers);
    persist({ players: nextPlayers });
    setNewPlayerName('');
  };

  const handleBulkAdd = () => {
    const names = bulkText
      .split(/[\n،,]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (names.length === 0) return;

    const added: PlayerEntry[] = names.map((name, idx) => ({
      id: `p-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
      name,
      mainTeamId: selectedMainTeamId,
    }));
    const nextPlayers = [...players, ...added];
    setPlayers(nextPlayers);
    persist({ players: nextPlayers });
    setBulkText('');
    setShowBulkAdd(false);
  };

  const handleLoadSample = () => {
    const baseTeams = mainTeams.length >= 2 ? mainTeams : DEFAULT_MAIN_TEAMS;
    const redId = baseTeams[0].id;
    const blueId = baseTeams[1].id;
    const nextPlayers: PlayerEntry[] = SAMPLE_PLAYERS.map((s, idx) => ({
      id: `sample-${idx}`,
      name: s.name,
      mainTeamId: s.mainTeamId === 'red' ? redId : blueId,
    }));
    setMainTeams(baseTeams);
    setPlayers(nextPlayers);
    setTeamCount(6);
    setTeamSize(2);
    persist({
      mainTeams: baseTeams,
      players: nextPlayers,
      teamCount: 6,
      teamSize: 2,
      distributionMode,
    });
    setResult(generateTeams(nextPlayers, baseTeams, 6, 2, distributionMode));
  };

  const handleCyclePlayerTeam = (playerId: string) => {
    const nextPlayers = players.map((p) => {
      if (p.id !== playerId) return p;
      const idx = mainTeams.findIndex((m) => m.id === p.mainTeamId);
      const nextTeam = mainTeams[(idx + 1) % mainTeams.length];
      return { ...p, mainTeamId: nextTeam.id };
    });
    setPlayers(nextPlayers);
    persist({ players: nextPlayers });
  };

  const handleDeletePlayer = (playerId: string) => {
    const nextPlayers = players.filter((p) => p.id !== playerId);
    setPlayers(nextPlayers);
    persist({ players: nextPlayers });
  };

  const handleClearPlayers = () => {
    setPlayers([]);
    setResult(null);
    persist({ players: [] });
  };

  const handleAddMainTeam = () => {
    const nextIdx = mainTeams.length - DEFAULT_MAIN_TEAMS.length;
    const template = EXTRA_MAIN_TEAM_PALETTE[nextIdx % EXTRA_MAIN_TEAM_PALETTE.length];
    const newTeam: MainTeamDef = {
      id: `mt-${Date.now()}`,
      name: template.name,
      color: template.color,
      softBg: template.softBg,
    };
    const nextMainTeams = [...mainTeams, newTeam];
    setMainTeams(nextMainTeams);
    persist({ mainTeams: nextMainTeams });
  };

  const handleRenameMainTeam = (id: string, name: string) => {
    const nextMainTeams = mainTeams.map((mt) => (mt.id === id ? { ...mt, name } : mt));
    setMainTeams(nextMainTeams);
    persist({ mainTeams: nextMainTeams });
  };

  const handleGenerate = () => {
    if (players.length === 0) return;
    const generated = generateTeams(players, mainTeams, teamCount, teamSize, distributionMode);
    setResult(generated);
    setSentToDoar(false);
  };

  const handleSendToDoarScoreboard = () => {
    if (!result) return;
    const firstMainTeamId = mainTeams[0]?.id ?? 'red';
    const pairs: DoarPairEntry[] = result.teams.slice(0, 6).map((t, idx) => {
      const teamFlag: 'a' | 'b' =
        t.members[0]?.mainTeamId === firstMainTeamId ? 'a' : idx < 3 ? 'a' : 'b';
      const label = t.members.map((m) => m.name).join(' و ') || t.name;
      return {
        id: `dp-${idx + 1}`,
        team: teamFlag,
        pairName: label,
        words: 0,
        roundWinBonus: false,
      };
    });
    setScoreState((prev) => ({
      ...prev,
      currentNight: {
        ...prev.currentNight,
        doarPairs: pairs,
        updatedAt: Date.now(),
      },
    }));
    setSentToDoar(true);
    window.setTimeout(() => setSentToDoar(false), 1800);
    setActiveTab('scoreboard');
  };

  const handleCopyResult = async () => {
    if (!result) return;
    const lines = result.teams.map((t) => {
      const membersText = t.members
        .map((m) => {
          const mt = mainTeamMap.get(m.mainTeamId);
          return mt ? `${m.name} (${mt.name})` : m.name;
        })
        .join(' و ');
      const mixText = t.breakdown
        .map((b) => `${toPersianDigits(b.count)} از ${b.team.name}`)
        .join('، ');
      return `${toPersianDigits(t.name)}: ${membersText || 'خالی'}${mixText ? ` [${mixText}]` : ''}`;
    });
    if (result.leftovers.length > 0) {
      lines.push(`ذخیره: ${result.leftovers.map((l) => l.name).join('، ')}`);
    }

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  const totalNeeded = teamCount * teamSize;

  return (
    <div className="stack-md">
      {/* Main Teams & Add Player Card */}
      <section className="mm-card mm-card-cyan stack-sm">
        <div className="row-between">
          <div>
            <div style={{ fontWeight: 900, fontSize: 16 }}>تیم‌ساز هوشمند مسابقه محله</div>
            <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
              تیم اصلی هر نفر را مشخص کنید و به n تیم n نفره تقسیم کنید
            </div>
          </div>

          <button
            type="button"
            className="mm-chip"
            onClick={() => setEditingTeams((v) => !v)}
          >
            <Edit3 size={13} />
            <span>تیم‌های اصلی</span>
          </button>
        </div>

        {/* Main Teams Editor */}
        {editingTeams && (
          <div
            className="stack-sm"
            style={{
              background: '#fff',
              border: '2px solid var(--ink)',
              borderRadius: 14,
              padding: 10,
            }}
          >
            <div className="row-between">
              <strong style={{ fontSize: 13 }}>نام تیم‌های اصلی</strong>
              {mainTeams.length < 5 && (
                <button type="button" className="mm-chip" onClick={handleAddMainTeam}>
                  <Plus size={13} />
                  <span>افزودن تیم اصلی</span>
                </button>
              )}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              {mainTeams.map((mt) => (
                <div key={mt.id} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span
                    style={{
                      width: 14,
                      height: 14,
                      borderRadius: '50%',
                      background: mt.color,
                      border: '1.5px solid var(--ink)',
                      flexShrink: 0,
                    }}
                  />
                  <input
                    type="text"
                    className="mm-input"
                    style={{ padding: '6px 8px', fontSize: 13 }}
                    value={mt.name}
                    onChange={(e) => handleRenameMainTeam(mt.id, e.target.value)}
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Select Main Team for Next Player */}
        <div className="row-wrap">
          <span style={{ fontSize: 12, fontWeight: 800 }}>تیم اصلی:</span>
          {mainTeams.map((mt) => {
            const active = selectedMainTeamId === mt.id;
            const count = players.filter((p) => p.mainTeamId === mt.id).length;
            return (
              <button
                key={mt.id}
                type="button"
                className="mm-chip"
                onClick={() => setSelectedMainTeamId(mt.id)}
                style={{
                  background: active ? mt.color : mt.softBg,
                  color: active ? '#fff' : 'var(--ink)',
                  borderColor: active ? 'var(--ink)' : mt.color,
                }}
              >
                <span>{mt.name}</span>
                <span style={{ opacity: 0.85 }}>({toPersianDigits(count)})</span>
              </button>
            );
          })}
        </div>

        {/* Add Single Player Form */}
        <form onSubmit={handleAddPlayer} style={{ display: 'flex', gap: 8 }}>
          <input
            type="text"
            className="mm-input"
            placeholder="نام شرکت‌کننده (مثلاً ساسان)"
            value={newPlayerName}
            onChange={(e) => setNewPlayerName(e.target.value)}
          />
          <button
            type="submit"
            className="mm-btn mm-btn-cyan"
            style={{ padding: '0 14px', fontSize: 13, flexShrink: 0 }}
          >
            <UserPlus size={16} />
            <span>افزودن</span>
          </button>
        </form>

        {/* Quick Tools */}
        <div className="row-wrap">
          <button
            type="button"
            className="mm-chip"
            onClick={() => setShowBulkAdd((v) => !v)}
          >
            <ListPlus size={13} />
            <span>ورود گروهی اسم‌ها</span>
          </button>
          <button type="button" className="mm-chip" onClick={handleLoadSample}>
            <Sparkles size={13} />
            <span>نمونه ۱۲ نفره</span>
          </button>
          {players.length > 0 && (
            <button type="button" className="mm-chip" onClick={handleClearPlayers}>
              <Trash2 size={13} color="#D9381E" />
              <span>پاک کردن لیست</span>
            </button>
          )}
        </div>

        {showBulkAdd && (
          <div className="stack-sm">
            <textarea
              className="mm-textarea"
              rows={3}
              placeholder={`اسامی اعضای «${mainTeamMap.get(selectedMainTeamId)?.name ?? ''}» را با Enter یا ویرگول جدا کنید...`}
              value={bulkText}
              onChange={(e) => setBulkText(e.target.value)}
            />
            <button
              type="button"
              className="mm-btn mm-btn-mint"
              style={{ padding: '9px 12px', fontSize: 13 }}
              onClick={handleBulkAdd}
            >
              افزودن همه به {mainTeamMap.get(selectedMainTeamId)?.name}
            </button>
          </div>
        )}

        {/* Players List */}
        {players.length > 0 && (
          <div className="stack-sm" style={{ marginTop: 4 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--ink-muted)' }}>
              کل نفرات ثبت‌شده: {toPersianDigits(players.length)} نفر (برای تغییر تیم اصلی روی نشان تیم بزنید)
            </div>
            <div className="row-wrap">
              {players.map((p) => {
                const mt = mainTeamMap.get(p.mainTeamId) ?? mainTeams[0];
                return (
                  <div
                    key={p.id}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      background: '#fff',
                      border: '2px solid var(--ink)',
                      borderRadius: 999,
                      padding: '4px 8px',
                      fontSize: 12,
                      fontWeight: 800,
                    }}
                  >
                    <span>{p.name}</span>
                    <button
                      type="button"
                      onClick={() => handleCyclePlayerTeam(p.id)}
                      title="تغییر تیم اصلی"
                      style={{
                        background: mt.color,
                        color: '#fff',
                        border: 'none',
                        borderRadius: 999,
                        padding: '2px 7px',
                        fontSize: 11,
                        fontWeight: 700,
                        fontFamily: 'inherit',
                        cursor: 'pointer',
                      }}
                    >
                      {mt.name}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeletePlayer(p.id)}
                      aria-label={`حذف ${p.name}`}
                      style={{
                        border: 'none',
                        background: 'transparent',
                        color: '#D9381E',
                        cursor: 'pointer',
                        padding: 0,
                        display: 'inline-flex',
                      }}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Split Configuration Card */}
      <section className="mm-card mm-card-amber stack-sm">
        <div style={{ fontWeight: 900, fontSize: 15 }}>تنظیم تعداد تیم‌ها و نوع قرعه‌کشی</div>

        <div className="scroll-x">
          {SPLIT_PRESETS.map((preset) => {
            const active = teamCount === preset.count && teamSize === preset.size;
            return (
              <button
                key={preset.label}
                type="button"
                className={`mm-chip ${active ? 'active' : ''}`}
                onClick={() => {
                  setTeamCount(preset.count);
                  setTeamSize(preset.size);
                  persist({ teamCount: preset.count, teamSize: preset.size });
                }}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <div>
            <label style={{ fontSize: 12, fontWeight: 700, display: 'block', marginBottom: 4 }}>
              تعداد تیم‌های خروجی (n تیم)
            </label>
            <input
              type="number"
              min={1}
              max={20}
              className="mm-input"
              value={teamCount}
              onChange={(e) => {
                const v = Math.max(1, Math.min(20, Number(e.target.value) || 1));
                setTeamCount(v);
                persist({ teamCount: v });
              }}
            />
          </div>
          <div>
            <label style={{ fontSize: 12, fontWeight: 700, display: 'block', marginBottom: 4 }}>
              نفر در هر تیم (n نفره)
            </label>
            <input
              type="number"
              min={1}
              max={20}
              className="mm-input"
              value={teamSize}
              onChange={(e) => {
                const v = Math.max(1, Math.min(20, Number(e.target.value) || 1));
                setTeamSize(v);
                persist({ teamSize: v });
              }}
            />
          </div>
        </div>

        {/* 3-way Distribution Mode Selector */}
        <div className="stack-sm">
          <div style={{ fontSize: 12, fontWeight: 800 }}>نحوه انتخاب اعضای هر تیم:</div>
          <div className="stack-sm" style={{ gap: 6 }}>
            {[
              {
                id: 'same-team' as const,
                title: 'همه افراد هر تیم رندوم از یک تیم اصلی باشند',
                desc: 'مناسب بازی دُور (مثلاً ۳ زوج از تیم الف + ۳ زوج از تیم ب)',
              },
              {
                id: 'mixed' as const,
                title: 'ترکیب متعادل از تیم‌های اصلی',
                desc: 'مثلاً در هر تیم ۱ نفر از قرمز و ۱ نفر از آبی',
              },
              {
                id: 'random' as const,
                title: 'کاملاً تصادفی (درهم)',
                desc: 'بدون در نظر گرفتن تیم اصلی افراد',
              },
            ].map((opt) => {
              const selected = distributionMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setDistributionMode(opt.id);
                    persist({ distributionMode: opt.id });
                  }}
                  style={{
                    textAlign: 'right',
                    background: selected ? 'var(--dark)' : '#fff',
                    color: selected ? '#fff' : 'var(--ink)',
                    border: '2px solid var(--ink)',
                    borderRadius: 12,
                    padding: '8px 10px',
                    cursor: 'pointer',
                    fontFamily: 'inherit',
                  }}
                >
                  <div style={{ fontSize: 13, fontWeight: 800 }}>{opt.title}</div>
                  <div style={{ fontSize: 11, opacity: 0.78 }}>{opt.desc}</div>
                </button>
              );
            })}
          </div>
        </div>

        {players.length > 0 && players.length !== totalNeeded && (
          <div
            style={{
              background: '#fff',
              border: '1.5px dashed var(--amber)',
              borderRadius: 12,
              padding: '7px 10px',
              fontSize: 12,
              fontWeight: 700,
              color: 'var(--ink-muted)',
            }}
          >
            ظرفیت انتخابی: {toPersianDigits(totalNeeded)} نفر ({toPersianDigits(teamCount)} تیم{' '}
            {toPersianDigits(teamSize)} نفره) • نفرات فعلی: {toPersianDigits(players.length)} نفر
          </div>
        )}

        <button
          type="button"
          className="mm-btn mm-btn-pink"
          disabled={players.length === 0}
          onClick={handleGenerate}
          style={{ padding: '12px 14px', fontSize: 15 }}
        >
          <Shuffle size={18} />
          <span>ساخت تیم‌ها و قرعه‌کشی</span>
        </button>
      </section>

      {/* Output Generated Teams */}
      {result && (
        <section className="mm-card mm-card-mint stack-sm">
          <div className="row-between">
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 900, fontSize: 15 }}>
              <Users size={18} color="#209E70" />
              <span>نتیجه تیم‌بندی</span>
            </div>

            <div style={{ display: 'flex', gap: 6 }}>
              <button type="button" className="mm-chip" onClick={handleGenerate}>
                <Shuffle size={13} />
                <span>قرعه مجدد</span>
              </button>
              <button type="button" className="mm-chip active" onClick={handleCopyResult}>
                {copied ? <Check size={13} /> : <Copy size={13} />}
                <span>{copied ? 'کپی شد!' : 'کپی لیست'}</span>
              </button>
            </div>
          </div>

          <div className="stack-sm">
            {result.teams.map((team) => (
              <div
                key={team.index}
                style={{
                  background: '#ffffff',
                  border: '2px solid var(--ink)',
                  borderRadius: 16,
                  padding: '10px 12px',
                }}
              >
                <div className="row-between" style={{ marginBottom: 8 }}>
                  <strong style={{ fontSize: 15 }}>{toPersianDigits(team.name)}</strong>
                  <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--ink-muted)' }}>
                    {team.breakdown.length > 0
                      ? team.breakdown
                          .map((b) => `${toPersianDigits(b.count)} از ${b.team.name}`)
                          .join(' • ')
                      : 'خالی'}
                  </span>
                </div>

                {team.members.length === 0 ? (
                  <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>عضوی اختصاص نیافت</div>
                ) : (
                  <div className="row-wrap">
                    {team.members.map((m) => {
                      const mt = mainTeamMap.get(m.mainTeamId);
                      return (
                        <div
                          key={m.id}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                            background: mt?.softBg ?? '#f8fafc',
                            border: `2px solid ${mt?.color ?? '#cbd5e1'}`,
                            borderRadius: 12,
                            padding: '5px 10px',
                            fontSize: 13,
                            fontWeight: 800,
                          }}
                        >
                          <span>{m.name}</span>
                          {mt && (
                            <span
                              style={{
                                background: mt.color,
                                color: '#fff',
                                borderRadius: 999,
                                padding: '1px 7px',
                                fontSize: 11,
                                fontWeight: 700,
                              }}
                            >
                              {mt.name}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>

          {result.teams.length <= 6 && (
            <button
              type="button"
              className="mm-btn mm-btn-cyan"
              style={{ padding: '10px 12px', fontSize: 13 }}
              onClick={handleSendToDoarScoreboard}
            >
              <Send size={15} />
              <span>
                {sentToDoar ? 'به برگه بازی دُور ارسال شد!' : 'ارسال این زوج‌ها به امتیازدهی بازی دُور'}
              </span>
            </button>
          )}

          {result.leftovers.length > 0 && (
            <div
              style={{
                background: '#fff',
                border: '1.5px dashed var(--ink)',
                borderRadius: 12,
                padding: '8px 10px',
                fontSize: 12,
                fontWeight: 700,
              }}
            >
              نفرات ذخیره / باقیمانده:{' '}
              {result.leftovers
                .map((l) => {
                  const mt = mainTeamMap.get(l.mainTeamId);
                  return mt ? `${l.name} (${mt.name})` : l.name;
                })
                .join('، ')}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
