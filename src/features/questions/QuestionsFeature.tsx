import React, { useMemo, useRef, useState } from 'react';
import {
  Plus,
  Search,
  Trash2,
  Edit3,
  PlayCircle,
  CheckCircle2,
  RotateCcw,
  Download,
  Upload,
  X,
} from 'lucide-react';
import type { AppContextValue, QuestionItem } from '../../core/types';
import { toPersianDigits } from '../../core/persian';

export const QuestionsFeature: React.FC<{ ctx: AppContextValue }> = ({ ctx }) => {
  const { questions, setQuestions, openQuestionInTimer, markQuestionAsked } = ctx;

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'unasked' | 'asked'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('همه');
  const [editingItem, setEditingItem] = useState<QuestionItem | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);

  const [prompt, setPrompt] = useState('');
  const [ans1, setAns1] = useState('');
  const [ans2, setAns2] = useState('');
  const [ans3, setAns3] = useState('');
  const [category, setCategory] = useState('عمومی');
  const [mode, setMode] = useState<'all-three' | 'single-correct'>('all-three');
  const [correctIdx, setCorrectIdx] = useState<number>(0);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const categories = useMemo(() => {
    const set = new Set<string>(['همه']);
    questions.forEach((q) => set.add(q.category));
    return Array.from(set);
  }, [questions]);

  const filteredQuestions = useMemo(() => {
    const term = search.trim().toLowerCase();
    return questions.filter((q) => {
      if (statusFilter === 'unasked' && q.asked) return false;
      if (statusFilter === 'asked' && !q.asked) return false;
      if (categoryFilter !== 'همه' && q.category !== categoryFilter) return false;
      if (!term) return true;
      return (
        q.prompt.toLowerCase().includes(term) ||
        q.category.toLowerCase().includes(term) ||
        q.answers.some((a) => a.toLowerCase().includes(term))
      );
    });
  }, [questions, search, statusFilter, categoryFilter]);

  const unaskedCount = questions.filter((q) => !q.asked).length;

  const openCreateForm = () => {
    setEditingItem(null);
    setPrompt('');
    setAns1('');
    setAns2('');
    setAns3('');
    setCategory('عمومی');
    setMode('all-three');
    setCorrectIdx(0);
    setIsFormOpen(true);
  };

  const openEditForm = (item: QuestionItem) => {
    setEditingItem(item);
    setPrompt(item.prompt);
    setAns1(item.answers[0]);
    setAns2(item.answers[1]);
    setAns3(item.answers[2]);
    setCategory(item.category);
    if (item.correctIndex === null) {
      setMode('all-three');
      setCorrectIdx(0);
    } else {
      setMode('single-correct');
      setCorrectIdx(item.correctIndex);
    }
    setIsFormOpen(true);
  };

  const saveForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || !ans1.trim() || !ans2.trim() || !ans3.trim()) return;

    const nextData: QuestionItem = {
      id: editingItem ? editingItem.id : `q-${Date.now()}`,
      prompt: prompt.trim(),
      answers: [ans1.trim(), ans2.trim(), ans3.trim()],
      correctIndex: mode === 'single-correct' ? correctIdx : null,
      category: category.trim() || 'عمومی',
      asked: editingItem ? editingItem.asked : false,
      createdAt: editingItem ? editingItem.createdAt : Date.now(),
    };

    if (editingItem) {
      setQuestions((prev) => prev.map((q) => (q.id === editingItem.id ? nextData : q)));
    } else {
      setQuestions((prev) => [nextData, ...prev]);
    }
    setIsFormOpen(false);
  };

  const deleteQuestion = (id: string) => {
    setQuestions((prev) => prev.filter((q) => q.id !== id));
  };

  const resetAskedStatus = () => {
    setQuestions((prev) => prev.map((q) => ({ ...q, asked: false })));
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(questions, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mosabeghe-mahalleh-questions.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const importJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (Array.isArray(parsed)) {
          const sanitized: QuestionItem[] = parsed
            .filter((item) => item && item.prompt && Array.isArray(item.answers) && item.answers.length === 3)
            .map((item, idx) => ({
              id: String(item.id || `imp-${Date.now()}-${idx}`),
              prompt: String(item.prompt),
              answers: [String(item.answers[0]), String(item.answers[1]), String(item.answers[2])],
              correctIndex: typeof item.correctIndex === 'number' ? item.correctIndex : null,
              category: String(item.category || 'عمومی'),
              asked: Boolean(item.asked),
              createdAt: Number(item.createdAt || Date.now()),
            }));
          if (sanitized.length > 0) {
            setQuestions(sanitized);
          }
        }
      } catch {
        // Ignore invalid JSON silently
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="stack-md">
      {/* Top Action & Summary Card */}
      <section className="mm-card mm-card-purple stack-sm">
        <div className="row-between">
          <div>
            <div style={{ fontWeight: 900, fontSize: 16 }}>بایگانی سوالات سه‌جوابی</div>
            <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
              کل سوالات: {toPersianDigits(questions.length)} • باقی‌مانده:{' '}
              {toPersianDigits(unaskedCount)}
            </div>
          </div>

          <button
            type="button"
            className="mm-btn mm-btn-purple"
            style={{ padding: '9px 14px', fontSize: 13 }}
            onClick={openCreateForm}
          >
            <Plus size={17} />
            <span>سوال جدید</span>
          </button>
        </div>

        {/* Search */}
        <div style={{ position: 'relative' }}>
          <Search
            size={16}
            style={{
              position: 'absolute',
              right: 12,
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--ink-muted)',
            }}
          />
          <input
            type="text"
            className="mm-input"
            placeholder="جستجو در متن سوال یا جواب‌ها..."
            style={{ paddingRight: 36 }}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {/* Status Filters */}
        <div className="row-wrap">
          <button
            type="button"
            className={`mm-chip ${statusFilter === 'all' ? 'active' : ''}`}
            onClick={() => setStatusFilter('all')}
          >
            همه
          </button>
          <button
            type="button"
            className={`mm-chip ${statusFilter === 'unasked' ? 'active' : ''}`}
            onClick={() => setStatusFilter('unasked')}
          >
            پرسیده‌نشده ({toPersianDigits(unaskedCount)})
          </button>
          <button
            type="button"
            className={`mm-chip ${statusFilter === 'asked' ? 'active' : ''}`}
            onClick={() => setStatusFilter('asked')}
          >
            پرسیده‌شده ({toPersianDigits(questions.length - unaskedCount)})
          </button>
        </div>

        {/* Category Chips */}
        <div className="scroll-x">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`mm-chip ${categoryFilter === cat ? 'active' : ''}`}
              onClick={() => setCategoryFilter(cat)}
              style={
                categoryFilter === cat
                  ? { background: 'var(--purple)', borderColor: 'var(--ink)' }
                  : undefined
              }
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Backup / Reset Tools */}
        <div className="row-wrap" style={{ paddingTop: 2 }}>
          <button type="button" className="mm-chip" onClick={resetAskedStatus}>
            <RotateCcw size={13} />
            <span>شروع دور جدید (ریست وضعیت)</span>
          </button>
          <button type="button" className="mm-chip" onClick={exportJson}>
            <Download size={13} />
            <span>خروجی فایل</span>
          </button>
          <button
            type="button"
            className="mm-chip"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload size={13} />
            <span>ورود فایل</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            style={{ display: 'none' }}
            onChange={importJson}
          />
        </div>
      </section>

      {/* Add/Edit Question Modal Card */}
      {isFormOpen && (
        <form onSubmit={saveForm} className="mm-card mm-card-amber stack-sm">
          <div className="row-between">
            <div style={{ fontWeight: 900, fontSize: 15 }}>
              {editingItem ? 'ویرایش سوال' : 'افزودن سوال سه‌جوابی جدید'}
            </div>
            <button
              type="button"
              className="mm-chip"
              onClick={() => setIsFormOpen(false)}
              aria-label="بستن"
            >
              <X size={15} />
            </button>
          </div>

          <textarea
            className="mm-textarea"
            rows={2}
            placeholder="متن سوال (مثلاً: سه تا شهر که با حرف س شروع می‌شوند؟)"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            required
          />

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <input
              type="text"
              className="mm-input"
              placeholder="دسته‌بندی (مثلاً عمومی)"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            />
            <select
              className="mm-select"
              value={mode}
              onChange={(e) => setMode(e.target.value as 'all-three' | 'single-correct')}
            >
              <option value="all-three">هر ۳ مورد جواب است</option>
              <option value="single-correct">۳ گزینه‌ای (۱ جواب صحیح)</option>
            </select>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
            <input
              type="text"
              className="mm-input"
              placeholder="جواب ۱"
              value={ans1}
              onChange={(e) => setAns1(e.target.value)}
              required
            />
            <input
              type="text"
              className="mm-input"
              placeholder="جواب ۲"
              value={ans2}
              onChange={(e) => setAns2(e.target.value)}
              required
            />
            <input
              type="text"
              className="mm-input"
              placeholder="جواب ۳"
              value={ans3}
              onChange={(e) => setAns3(e.target.value)}
              required
            />
          </div>

          {mode === 'single-correct' && (
            <div className="row-wrap" style={{ fontSize: 12, fontWeight: 700 }}>
              <span>گزینه صحیح:</span>
              {[0, 1, 2].map((idx) => (
                <button
                  key={idx}
                  type="button"
                  className={`mm-chip ${correctIdx === idx ? 'active' : ''}`}
                  onClick={() => setCorrectIdx(idx)}
                >
                  گزینه {toPersianDigits(idx + 1)}
                </button>
              ))}
            </div>
          )}

          <button type="submit" className="mm-btn mm-btn-mint" style={{ padding: '11px 14px', fontSize: 14 }}>
            {editingItem ? 'ذخیره تغییرات' : 'افزودن به بایگانی'}
          </button>
        </form>
      )}

      {/* Questions List */}
      {filteredQuestions.length === 0 ? (
        <div className="mm-card" style={{ textAlign: 'center', color: 'var(--ink-muted)', padding: 24 }}>
          سوالی با این فیلتر پیدا نشد.
        </div>
      ) : (
        <div className="stack-sm">
          {filteredQuestions.map((q) => (
            <article
              key={q.id}
              className={`mm-card ${q.asked ? '' : 'mm-card-purple'}`}
              style={{ opacity: q.asked ? 0.78 : 1 }}
            >
              <div className="row-between" style={{ marginBottom: 6 }}>
                <span className="mm-chip" style={{ fontSize: 11, padding: '2px 9px' }}>
                  {q.category}
                </span>

                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className="mm-chip"
                    onClick={() => markQuestionAsked(q.id, !q.asked)}
                    style={
                      q.asked
                        ? { background: 'var(--mint-soft)', borderColor: 'var(--mint)' }
                        : undefined
                    }
                  >
                    <CheckCircle2 size={13} />
                    <span>{q.asked ? 'پرسیده شد' : 'علامت بزن'}</span>
                  </button>
                  <button
                    type="button"
                    className="mm-chip"
                    onClick={() => openEditForm(q)}
                    aria-label="ویرایش"
                  >
                    <Edit3 size={13} />
                  </button>
                  <button
                    type="button"
                    className="mm-chip"
                    onClick={() => deleteQuestion(q.id)}
                    aria-label="حذف"
                  >
                    <Trash2 size={13} color="#D9381E" />
                  </button>
                </div>
              </div>

              <div style={{ fontWeight: 800, fontSize: 15, marginBottom: 8 }}>{q.prompt}</div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, 1fr)',
                  gap: 6,
                  marginBottom: 10,
                }}
              >
                {q.answers.map((ans, idx) => {
                  const highlight = q.correctIndex === null || q.correctIndex === idx;
                  return (
                    <div
                      key={idx}
                      style={{
                        background: highlight ? '#fff' : '#f1f5f9',
                        border: `1.5px solid ${highlight ? '#c084fc' : '#cbd5e1'}`,
                        borderRadius: 10,
                        padding: '6px 4px',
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

              <button
                type="button"
                className="mm-btn mm-btn-pink"
                style={{ width: '100%', padding: '9px 12px', fontSize: 13 }}
                onClick={() => openQuestionInTimer(q)}
              >
                <PlayCircle size={16} />
                <span>ارسال به تایمر ۵ ثانیه‌ای</span>
              </button>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
