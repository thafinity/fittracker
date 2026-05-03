require('dotenv').config();
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { Sequelize, DataTypes, Op } = require('sequelize');

const app = express();
app.use(cors());
app.use(express.json());

// Serve uploaded images statically
const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir);
app.use('/uploads', express.static(uploadDir));

// Multer config
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = /jpeg|jpg|png|webp/;
    const ok = allowed.test(file.mimetype) && allowed.test(path.extname(file.originalname).toLowerCase());
    ok ? cb(null, true) : cb(new Error('Only images allowed'));
  }
});

// Database
const sequelize = new Sequelize(process.env.DATABASE_URL, {
  dialect: 'postgres',
  logging: false,
});

// FoodLog Model — added isCheatMeal + photoUrl
const FoodLog = sequelize.define('FoodLog', {
  name:        { type: DataTypes.STRING,   allowNull: false },
  calories:    { type: DataTypes.INTEGER,  allowNull: false },
  protein:     { type: DataTypes.INTEGER,  defaultValue: 0 },
  carbs:       { type: DataTypes.INTEGER,  defaultValue: 0 },
  fat:         { type: DataTypes.INTEGER,  defaultValue: 0 },
  mealType:    { type: DataTypes.STRING,   defaultValue: 'lunch' },
  date:        { type: DataTypes.DATEONLY, allowNull: false },
  isCheatMeal: { type: DataTypes.BOOLEAN,  defaultValue: false },
  photoUrl:    { type: DataTypes.STRING,   allowNull: true },
});

// ExerciseLog Model
const ExerciseLog = sequelize.define('ExerciseLog', {
  name:           { type: DataTypes.STRING,   allowNull: false },
  duration:       { type: DataTypes.INTEGER,  allowNull: false },
  caloriesBurned: { type: DataTypes.INTEGER,  allowNull: false },
  category:       { type: DataTypes.STRING,   defaultValue: 'cardio' },
  date:           { type: DataTypes.DATEONLY, allowNull: false },
});

// ─── FOOD ROUTES ────────────────────────────────────────────

app.get('/api/foodlogs', async (req, res) => {
  try {
    const logs = await FoodLog.findAll({
      where: { date: req.query.date },
      order: [['createdAt', 'ASC']]
    });
    res.json(logs);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Supports multipart/form-data for optional photo upload
app.post('/api/foodlogs', upload.single('photo'), async (req, res) => {
  try {
    const body = req.body;
    const photoUrl = req.file ? `/uploads/${req.file.filename}` : null;
    const newLog = await FoodLog.create({
      name:        body.name,
      calories:    parseInt(body.calories),
      protein:     parseInt(body.protein)  || 0,
      carbs:       parseInt(body.carbs)    || 0,
      fat:         parseInt(body.fat)      || 0,
      mealType:    body.mealType || 'lunch',
      date:        body.date,
      isCheatMeal: body.isCheatMeal === 'true' || body.isCheatMeal === true,
      photoUrl,
    });
    res.status(201).json(newLog);
  } catch (err) {
    console.error('Create food error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/foodlogs/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: 'Invalid ID' });
    const log = await FoodLog.findByPk(id);
    if (!log) return res.status(404).json({ error: 'Not found' });
    if (log.photoUrl) {
      const filePath = path.join(__dirname, log.photoUrl);
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    }
    await log.destroy();
    res.json({ message: 'Deleted' });
  } catch (err) {
    console.error('Delete food error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ─── EXERCISE ROUTES ────────────────────────────────────────

app.get('/api/exercises', async (req, res) => {
  try {
    const logs = await ExerciseLog.findAll({
      where: { date: req.query.date },
      order: [['createdAt', 'ASC']]
    });
    res.json(logs);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/exercises', async (req, res) => {
  try {
    const newLog = await ExerciseLog.create(req.body);
    res.status(201).json(newLog);
  } catch (err) {
    console.error('Create exercise error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/exercises/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: 'Invalid ID' });
    const deleted = await ExerciseLog.destroy({ where: { id } });
    if (deleted === 0) return res.status(404).json({ error: 'Not found' });
    res.json({ message: 'Deleted' });
  } catch (err) {
    console.error('Delete exercise error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ─── WEEKLY RECAP ───────────────────────────────────────────
// GET /api/weekly?startDate=2025-01-06

app.get('/api/weekly', async (req, res) => {
  try {
    const { startDate } = req.query;
    if (!startDate) return res.status(400).json({ error: 'startDate required' });

    const start = new Date(startDate);
    const end = new Date(startDate);
    end.setDate(end.getDate() + 6);

    const startStr = start.toISOString().split('T')[0];
    const endStr   = end.toISOString().split('T')[0];

    const [foodLogs, exerciseLogs] = await Promise.all([
      FoodLog.findAll({ where: { date: { [Op.between]: [startStr, endStr] } }, order: [['date', 'ASC']] }),
      ExerciseLog.findAll({ where: { date: { [Op.between]: [startStr, endStr] } }, order: [['date', 'ASC']] })
    ]);

    const days = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(start);
      d.setDate(d.getDate() + i);
      const dateStr = d.toISOString().split('T')[0];
      const dayFood = foodLogs.filter(f => f.date === dateStr);
      const dayEx   = exerciseLogs.filter(e => e.date === dateStr);
      days.push({
        date:            dateStr,
        consumed:        dayFood.reduce((a, b) => a + b.calories, 0),
        burned:          dayEx.reduce((a, b) => a + b.caloriesBurned, 0),
        protein:         dayFood.reduce((a, b) => a + (b.protein || 0), 0),
        carbs:           dayFood.reduce((a, b) => a + (b.carbs || 0), 0),
        fat:             dayFood.reduce((a, b) => a + (b.fat || 0), 0),
        cheatMeals:      dayFood.filter(f => f.isCheatMeal).length,
        exerciseMinutes: dayEx.reduce((a, b) => a + b.duration, 0),
        foodCount:       dayFood.length,
      });
    }

    const totals = {
      consumed:        days.reduce((a, b) => a + b.consumed, 0),
      burned:          days.reduce((a, b) => a + b.burned, 0),
      protein:         days.reduce((a, b) => a + b.protein, 0),
      carbs:           days.reduce((a, b) => a + b.carbs, 0),
      fat:             days.reduce((a, b) => a + b.fat, 0),
      cheatMeals:      days.reduce((a, b) => a + b.cheatMeals, 0),
      exerciseMinutes: days.reduce((a, b) => a + b.exerciseMinutes, 0),
      activeDays:      days.filter(d => d.consumed > 0).length,
    };

    res.json({ startDate: startStr, endDate: endStr, days, totals });
  } catch (err) {
    console.error('Weekly error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ─── START ───────────────────────────────────────────────────
const startServer = async () => {
  try {
    await sequelize.authenticate();
    await sequelize.sync({ alter: true }); // adds new columns without dropping data
    console.log('✅ Postgres Connected & Tables Ready');
    app.listen(process.env.PORT || 5000, () =>
      console.log(`🚀 Server running on port ${process.env.PORT || 5000}`)
    );
  } catch (e) {
    console.error('❌ Server Error:', e.message);
    process.exit(1);
  }
};

startServer();