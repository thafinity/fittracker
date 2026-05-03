const { FoodLog, ExerciseLog, syncDB } = require('../lib/db');
const { Op } = require('sequelize');

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();

  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  await syncDB();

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
      ExerciseLog.findAll({ where: { date: { [Op.between]: [startStr, endStr] } }, order: [['date', 'ASC']] }),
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

    return res.json({ startDate: startStr, endDate: endStr, days, totals });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};