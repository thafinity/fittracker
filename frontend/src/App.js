import React, { useState, useEffect, useCallback, useRef } from 'react';
import './App.css';
import {
  getFoodLogs, createFoodLog, deleteFoodLog,
  getExerciseLogs, createExerciseLog, deleteExerciseLog,
  getWeeklyRecap
} from './frontend/api';

const MEAL_ICONS     = { breakfast: '🌅', lunch: '☀️', dinner: '🌙', snack: '🍪' };
const EXERCISE_ICONS = { cardio: '🏃', strength: '💪', flexibility: '🧘', sports: '⚽', other: '🏋️' };
const MEAL_COLORS    = { breakfast: '#f59e0b', lunch: '#10b981', dinner: '#6366f1', snack: '#ec4899' };
const EXERCISE_COLORS = { cardio: '#ef4444', strength: '#f97316', flexibility: '#8b5cf6', sports: '#14b8a6', other: '#64748b' };
const DAY_NAMES      = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const DAILY_CALORIE_GOAL = 2000;

function formatDate(d) {
  return d.toISOString().split('T')[0];
}

function getMonday(dateStr) {
  const d = new Date(dateStr);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  return formatDate(d);
}

// ─── DATE NAV ───────────────────────────────────────────────
function DateNav({ date, setDate }) {
  const today = formatDate(new Date());
  const prev = () => { const d = new Date(date); d.setDate(d.getDate() - 1); setDate(formatDate(d)); };
  const next = () => { const d = new Date(date); d.setDate(d.getDate() + 1); setDate(formatDate(d)); };
  const label = date === today ? 'Hari Ini' : date === formatDate(new Date(Date.now() - 86400000)) ? 'Kemarin' : date;
  return (
    <div className="date-nav">
      <button className="date-btn" onClick={prev}>‹</button>
      <div className="date-label">
        <span className="date-main">{label}</span>
        {label !== date && <span className="date-sub">{date}</span>}
      </div>
      <button className="date-btn" onClick={next} disabled={date === today}>›</button>
    </div>
  );
}

// ─── CALORIE RING ───────────────────────────────────────────
function CalorieSummary({ consumed, burned, goal }) {
  const net = consumed - burned;
  const remaining = goal - net;
  const pct = Math.min(100, (net / goal) * 100);
  const overGoal = net > goal;
  return (
    <div className="calorie-summary">
      <div className="ring-container">
        <svg className="ring" viewBox="0 0 120 120">
          <circle cx="60" cy="60" r="50" fill="none" stroke="#1e293b" strokeWidth="10"/>
          <circle cx="60" cy="60" r="50" fill="none"
            stroke={overGoal ? '#ef4444' : '#84cc16'}
            strokeWidth="10"
            strokeDasharray={`${2 * Math.PI * 50}`}
            strokeDashoffset={`${2 * Math.PI * 50 * (1 - pct / 100)}`}
            strokeLinecap="round"
            transform="rotate(-90 60 60)"
            style={{ transition: 'stroke-dashoffset 0.6s ease' }}
          />
        </svg>
        <div className="ring-center">
          <span className="ring-val" style={{ color: overGoal ? '#ef4444' : '#84cc16' }}>{net}</span>
          <span className="ring-label">net kcal</span>
        </div>
      </div>
      <div className="macro-stats">
        <div className="stat-block">
          <span className="stat-val consumed">{consumed}</span>
          <span className="stat-name">Dimakan</span>
        </div>
        <div className="stat-divider">-</div>
        <div className="stat-block">
          <span className="stat-val burned">{burned}</span>
          <span className="stat-name">Dibakar</span>
        </div>
        <div className="stat-divider">=</div>
        <div className="stat-block">
          <span className="stat-val" style={{ color: overGoal ? '#ef4444' : '#84cc16' }}>{remaining}</span>
          <span className="stat-name">{overGoal ? 'Lebih' : 'Sisa'}</span>
        </div>
      </div>
    </div>
  );
}

// ─── FOOD FORM ──────────────────────────────────────────────
function FoodForm({ date, onAdd }) {
  const [form, setForm] = useState({ name: '', calories: '', protein: '', carbs: '', fat: '', mealType: 'lunch', isCheatMeal: false });
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const fileRef = useRef();

  const handle = (e) => {
    const { name, value, type, checked } = e.target;
    setForm(f => ({ ...f, [name]: type === 'checkbox' ? checked : value }));
  };

  const handlePhoto = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const removePhoto = () => {
    setPhotoFile(null);
    setPhotoPreview(null);
    if (fileRef.current) fileRef.current.value = '';
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.calories) return;
    setLoading(true);
    try {
      const payload = {
        name: form.name.trim(),
        calories: Number(form.calories),
        protein: Number(form.protein) || 0,
        carbs: Number(form.carbs) || 0,
        fat: Number(form.fat) || 0,
        mealType: form.mealType,
        date,
        isCheatMeal: form.isCheatMeal,
      };
      await createFoodLog(payload, photoFile);
      setForm({ name: '', calories: '', protein: '', carbs: '', fat: '', mealType: 'lunch', isCheatMeal: false });
      setPhotoFile(null);
      setPhotoPreview(null);
      if (fileRef.current) fileRef.current.value = '';
      onAdd();
    } catch (err) {
      console.error('Food error:', err.response?.data || err.message);
      alert('Error: ' + (err.response?.data?.error || err.message));
    } finally { setLoading(false); }
  };

  return (
    <form className="log-form" onSubmit={submit}>
      <div className="form-row">
        <input className="form-input flex-3" name="name" placeholder="Nama makanan (e.g. Nasi Goreng)" value={form.name} onChange={handle} required />
        <input className="form-input flex-1" name="calories" type="number" placeholder="kcal" value={form.calories} onChange={handle} required min="0" />
      </div>
      <div className="form-row">
        <input className="form-input" name="protein" type="number" placeholder="Protein (g)" value={form.protein} onChange={handle} min="0" />
        <input className="form-input" name="carbs" type="number" placeholder="Karbo (g)" value={form.carbs} onChange={handle} min="0" />
        <input className="form-input" name="fat" type="number" placeholder="Lemak (g)" value={form.fat} onChange={handle} min="0" />
      </div>
      <div className="form-row">
        <select className="form-select" name="mealType" value={form.mealType} onChange={handle}>
          {Object.entries(MEAL_ICONS).map(([k, v]) => <option key={k} value={k}>{v} {k.charAt(0).toUpperCase() + k.slice(1)}</option>)}
        </select>
        <label className="cheat-toggle">
          <input type="checkbox" name="isCheatMeal" checked={form.isCheatMeal} onChange={handle} />
          <span className={`cheat-label ${form.isCheatMeal ? 'active' : ''}`}>🍕 Cheat Meal</span>
        </label>
      </div>

      {/* Photo upload */}
      <div className="form-row photo-row">
        {photoPreview ? (
          <div className="photo-preview-wrap">
            <img src={photoPreview} alt="preview" className="photo-preview" />
            <button type="button" className="btn-remove-photo" onClick={removePhoto}>× Hapus Foto</button>
          </div>
        ) : (
          <label className="btn-photo">
            📷 Tambah Foto
            <input ref={fileRef} type="file" accept="image/*" onChange={handlePhoto} style={{ display: 'none' }} />
          </label>
        )}
        <button className="btn-add" type="submit" disabled={loading}>{loading ? '…' : '+ Tambah Makanan'}</button>
      </div>
    </form>
  );
}

// ─── EXERCISE FORM ──────────────────────────────────────────
function ExerciseForm({ date, onAdd }) {
  const [form, setForm] = useState({ name: '', duration: '', caloriesBurned: '', category: 'cardio' });
  const [loading, setLoading] = useState(false);
  const handle = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.duration || !form.caloriesBurned) return;
    setLoading(true);
    try {
      await createExerciseLog({ name: form.name.trim(), duration: Number(form.duration), caloriesBurned: Number(form.caloriesBurned), category: form.category, date });
      setForm({ name: '', duration: '', caloriesBurned: '', category: 'cardio' });
      onAdd();
    } catch (err) {
      alert('Error: ' + (err.response?.data?.error || err.message));
    } finally { setLoading(false); }
  };

  return (
    <form className="log-form" onSubmit={submit}>
      <div className="form-row">
        <input className="form-input flex-3" name="name" placeholder="Olahraga (e.g. Lari Pagi)" value={form.name} onChange={handle} required />
        <input className="form-input flex-1" name="duration" type="number" placeholder="menit" value={form.duration} onChange={handle} required min="1" />
        <input className="form-input flex-1" name="caloriesBurned" type="number" placeholder="kcal" value={form.caloriesBurned} onChange={handle} required min="0" />
      </div>
      <div className="form-row">
        <select className="form-select" name="category" value={form.category} onChange={handle}>
          {Object.entries(EXERCISE_ICONS).map(([k, v]) => <option key={k} value={k}>{v} {k.charAt(0).toUpperCase() + k.slice(1)}</option>)}
        </select>
        <button className="btn-add exercise" type="submit" disabled={loading}>{loading ? '…' : '+ Tambah Olahraga'}</button>
      </div>
    </form>
  );
}

// ─── FOOD ITEM ──────────────────────────────────────────────
function FoodItem({ item, onDelete }) {
  const [showPhoto, setShowPhoto] = useState(false);
  return (
    <div className={`log-item food-item ${item.isCheatMeal ? 'cheat-meal' : ''}`}>
      {item.isCheatMeal && <span className="cheat-badge">🍕 Cheat</span>}
      <div className="item-icon" style={{ background: MEAL_COLORS[item.mealType] + '22', color: MEAL_COLORS[item.mealType] }}>
        {MEAL_ICONS[item.mealType]}
      </div>
      <div className="item-info">
        <span className="item-name">{item.name}</span>
        <div className="item-macros">
          {item.protein > 0 && <span className="macro p">P: {item.protein}g</span>}
          {item.carbs > 0 && <span className="macro c">C: {item.carbs}g</span>}
          {item.fat > 0 && <span className="macro f">F: {item.fat}g</span>}
          <span className="meal-badge" style={{ background: MEAL_COLORS[item.mealType] + '33', color: MEAL_COLORS[item.mealType] }}>{item.mealType}</span>
          {item.photoUrl && (
            <button className="btn-view-photo" onClick={() => setShowPhoto(true)}>📷</button>
          )}
        </div>
      </div>
      <div className="item-cal">{item.calories} <span>kcal</span></div>
      <button className="btn-delete" onClick={() => onDelete(item.id)}>×</button>

      {showPhoto && item.photoUrl && (
        <div className="photo-modal" onClick={() => setShowPhoto(false)}>
          <div className="photo-modal-inner">
            <img src={`http://localhost:5000${item.photoUrl}`} alt={item.name} />
            <p>{item.name}</p>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── EXERCISE ITEM ──────────────────────────────────────────
function ExerciseItem({ item, onDelete }) {
  return (
    <div className="log-item exercise-item">
      <div className="item-icon" style={{ background: EXERCISE_COLORS[item.category] + '22', color: EXERCISE_COLORS[item.category] }}>
        {EXERCISE_ICONS[item.category]}
      </div>
      <div className="item-info">
        <span className="item-name">{item.name}</span>
        <div className="item-macros">
          <span className="macro p">{item.duration} min</span>
          <span className="exercise-badge" style={{ background: EXERCISE_COLORS[item.category] + '33', color: EXERCISE_COLORS[item.category] }}>{item.category}</span>
        </div>
      </div>
      <div className="item-cal burned">-{item.caloriesBurned} <span>kcal</span></div>
      <button className="btn-delete" onClick={() => onDelete(item.id)}>×</button>
    </div>
  );
}

// ─── MACRO BAR ──────────────────────────────────────────────
function MacroBar({ protein, carbs, fat }) {
  const total = protein + carbs + fat;
  if (total === 0) return null;
  const pPct = (protein / total) * 100;
  const cPct = (carbs / total) * 100;
  const fPct = (fat / total) * 100;
  return (
    <div className="macro-bar-container">
      <div className="macro-bar-label">
        <span style={{ color: '#60a5fa' }}>Protein {Math.round(pPct)}%</span>
        <span style={{ color: '#fbbf24' }}>Karbo {Math.round(cPct)}%</span>
        <span style={{ color: '#f87171' }}>Lemak {Math.round(fPct)}%</span>
      </div>
      <div className="macro-bar">
        <div style={{ width: `${pPct}%`, background: '#60a5fa' }} />
        <div style={{ width: `${cPct}%`, background: '#fbbf24' }} />
        <div style={{ width: `${fPct}%`, background: '#f87171' }} />
      </div>
      <div className="macro-bar-vals">
        <span>{protein}g protein</span>
        <span>{carbs}g karbo</span>
        <span>{fat}g lemak</span>
      </div>
    </div>
  );
}

// ─── WEEKLY RECAP ───────────────────────────────────────────
function WeeklyRecap() {
  const [weekStart, setWeekStart] = useState(getMonday(formatDate(new Date())));
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetch = async () => {
      setLoading(true);
      try {
        const res = await getWeeklyRecap(weekStart);
        setData(res.data);
      } catch (err) {
        console.error(err);
      } finally { setLoading(false); }
    };
    fetch();
  }, [weekStart]);

  const prevWeek = () => {
    const d = new Date(weekStart);
    d.setDate(d.getDate() - 7);
    setWeekStart(formatDate(d));
  };
  const nextWeek = () => {
    const d = new Date(weekStart);
    d.setDate(d.getDate() + 7);
    const today = formatDate(new Date());
    if (formatDate(d) <= today) setWeekStart(formatDate(d));
  };

  const maxConsumed = data ? Math.max(...data.days.map(d => d.consumed), 1) : 1;

  if (loading) return <div className="loading">Memuat rekap mingguan…</div>;
  if (!data) return null;

  const { totals } = data;

  return (
    <div className="weekly-recap">
      {/* Week nav */}
      <div className="week-nav">
        <button className="date-btn" onClick={prevWeek}>‹</button>
        <span className="week-label">{data.startDate} — {data.endDate}</span>
        <button className="date-btn" onClick={nextWeek}>›</button>
      </div>

      {/* Bar chart */}
      <div className="week-chart">
        {data.days.map((day) => {
          const dayName = DAY_NAMES[new Date(day.date + 'T00:00:00').getDay()];
          const heightPct = maxConsumed > 0 ? (day.consumed / maxConsumed) * 100 : 0;
          const isToday = day.date === formatDate(new Date());
          return (
            <div key={day.date} className="week-bar-col">
              <div className="week-bar-wrap">
                <div
                  className={`week-bar ${day.cheatMeals > 0 ? 'cheat' : ''} ${isToday ? 'today' : ''}`}
                  style={{ height: `${Math.max(4, heightPct)}%` }}
                  title={`${day.consumed} kcal${day.cheatMeals > 0 ? ' 🍕' : ''}`}
                />
              </div>
              <span className="week-bar-day">{dayName}</span>
              <span className="week-bar-kcal">{day.consumed > 0 ? day.consumed : '–'}</span>
              {day.cheatMeals > 0 && <span className="week-cheat-dot">🍕</span>}
            </div>
          );
        })}
      </div>

      {/* Totals */}
      <div className="weekly-stats">
        <div className="wstat">
          <span className="wstat-val">{totals.consumed.toLocaleString()}</span>
          <span className="wstat-label">Total Kalori</span>
        </div>
        <div className="wstat">
          <span className="wstat-val burned">{totals.burned.toLocaleString()}</span>
          <span className="wstat-label">Total Bakar</span>
        </div>
        <div className="wstat">
          <span className="wstat-val">{Math.round(totals.consumed / 7)}</span>
          <span className="wstat-label">Rata-rata/hari</span>
        </div>
        <div className="wstat">
          <span className="wstat-val">{totals.exerciseMinutes}</span>
          <span className="wstat-label">Menit Olahraga</span>
        </div>
        <div className="wstat">
          <span className="wstat-val" style={{ color: totals.cheatMeals > 2 ? '#ef4444' : '#84cc16' }}>
            {totals.cheatMeals}
          </span>
          <span className="wstat-label">Cheat Meals</span>
        </div>
        <div className="wstat">
          <span className="wstat-val">{totals.activeDays}/7</span>
          <span className="wstat-label">Hari Aktif</span>
        </div>
      </div>

      {/* Macro totals */}
      <MacroBar protein={totals.protein} carbs={totals.carbs} fat={totals.fat} />

      {/* Daily detail */}
      <div className="weekly-days">
        {data.days.map(day => {
          const net = day.consumed - day.burned;
          const over = net > DAILY_CALORIE_GOAL;
          if (day.consumed === 0 && day.burned === 0) return null;
          return (
            <div key={day.date} className="weekly-day-row">
              <span className="wday-name">{DAY_NAMES[new Date(day.date + 'T00:00:00').getDay()]} <small>{day.date}</small></span>
              <span className="wday-food">{day.foodCount} makanan</span>
              {day.cheatMeals > 0 && <span className="wday-cheat">🍕 ×{day.cheatMeals}</span>}
              {day.exerciseMinutes > 0 && <span className="wday-ex">🏃 {day.exerciseMinutes}min</span>}
              <span className="wday-cal" style={{ color: over ? '#ef4444' : '#84cc16' }}>{net} kcal net</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── APP ────────────────────────────────────────────────────
export default function App() {
  const [date, setDate] = useState(formatDate(new Date()));
  const [foodLogs, setFoodLogs] = useState([]);
  const [exerciseLogs, setExerciseLogs] = useState([]);
  const [activeTab, setActiveTab] = useState('food');
  const [loading, setLoading] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [f, e] = await Promise.all([getFoodLogs(date), getExerciseLogs(date)]);
      setFoodLogs(f.data);
      setExerciseLogs(e.data);
    } catch (err) {
      console.error(err);
    } finally { setLoading(false); }
  }, [date]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleDeleteFood     = async (id) => { await deleteFoodLog(id);     fetchData(); };
  const handleDeleteExercise = async (id) => { await deleteExerciseLog(id); fetchData(); };

  const totalConsumed = foodLogs.reduce((a, b) => a + b.calories, 0);
  const totalBurned   = exerciseLogs.reduce((a, b) => a + b.caloriesBurned, 0);
  const totalProtein  = foodLogs.reduce((a, b) => a + (b.protein || 0), 0);
  const totalCarbs    = foodLogs.reduce((a, b) => a + (b.carbs || 0), 0);
  const totalFat      = foodLogs.reduce((a, b) => a + (b.fat || 0), 0);
  const totalMinutes  = exerciseLogs.reduce((a, b) => a + b.duration, 0);
  const cheatCount    = foodLogs.filter(f => f.isCheatMeal).length;

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-logo">
          <span className="logo-icon">🔥</span>
          <span className="logo-text">FitTrack</span>
        </div>
        <div className="header-tagline">Diet & Exercise Tracker</div>
      </header>

      <main className="app-main">
        {activeTab !== 'weekly' && (
          <>
            <DateNav date={date} setDate={setDate} />
            <CalorieSummary consumed={totalConsumed} burned={totalBurned} goal={DAILY_CALORIE_GOAL} />
            {totalMinutes > 0 && (
              <div className="exercise-summary-pill">🏃 {totalMinutes} menit olahraga hari ini</div>
            )}
            {cheatCount > 0 && (
              <div className="cheat-summary-pill">🍕 {cheatCount} cheat meal hari ini</div>
            )}
            <MacroBar protein={totalProtein} carbs={totalCarbs} fat={totalFat} />
          </>
        )}

        <div className="tabs">
          <button className={`tab ${activeTab === 'food' ? 'active' : ''}`} onClick={() => setActiveTab('food')}>
            🍽️ Makanan <span className="tab-count">{foodLogs.length}</span>
          </button>
          <button className={`tab ${activeTab === 'exercise' ? 'active exercise-tab' : ''}`} onClick={() => setActiveTab('exercise')}>
            💪 Olahraga <span className="tab-count">{exerciseLogs.length}</span>
          </button>
          <button className={`tab ${activeTab === 'weekly' ? 'active weekly-tab' : ''}`} onClick={() => setActiveTab('weekly')}>
            📊 Mingguan
          </button>
        </div>

        {activeTab === 'food' && (
          <section className="section">
            <FoodForm date={date} onAdd={fetchData} />
            {loading ? (
              <div className="loading">Memuat data…</div>
            ) : foodLogs.length === 0 ? (
              <div className="empty-state">
                <span className="empty-icon">🥗</span>
                <p>Belum ada catatan makanan hari ini</p>
                <p className="empty-sub">Tambahkan makananmu di atas!</p>
              </div>
            ) : (
              <div className="log-list">
                {foodLogs.map(item => <FoodItem key={item.id} item={item} onDelete={handleDeleteFood} />)}
              </div>
            )}
          </section>
        )}

        {activeTab === 'exercise' && (
          <section className="section">
            <ExerciseForm date={date} onAdd={fetchData} />
            {loading ? (
              <div className="loading">Memuat data…</div>
            ) : exerciseLogs.length === 0 ? (
              <div className="empty-state">
                <span className="empty-icon">🏋️</span>
                <p>Belum ada catatan olahraga hari ini</p>
                <p className="empty-sub">Catat olahragamu di atas!</p>
              </div>
            ) : (
              <div className="log-list">
                {exerciseLogs.map(item => <ExerciseItem key={item.id} item={item} onDelete={handleDeleteExercise} />)}
              </div>
            )}
          </section>
        )}

        {activeTab === 'weekly' && (
          <section className="section">
            <WeeklyRecap />
          </section>
        )}
      </main>
    </div>
  );
}