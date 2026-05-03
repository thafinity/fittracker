const { FoodLog, syncDB } = require('../lib/db');

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();

  await syncDB();

  // GET /api/foodlogs?date=2025-01-01
  if (req.method === 'GET') {
    try {
      const logs = await FoodLog.findAll({
        where: { date: req.query.date },
        order: [['createdAt', 'ASC']],
      });
      return res.json(logs);
    } catch (err) {
      return res.status(500).json({ error: err.message });
    }
  }

  // POST /api/foodlogs
  if (req.method === 'POST') {
    try {
      const { name, calories, protein, carbs, fat, mealType, date, isCheatMeal } = req.body;
      const newLog = await FoodLog.create({
        name, calories, protein, carbs, fat, mealType, date,
        isCheatMeal: isCheatMeal || false,
        photoUrl: null, // photo upload not supported on Vercel serverless
      });
      return res.status(201).json(newLog);
    } catch (err) {
      return res.status(500).json({ error: err.message });
    }
  }

  // DELETE /api/foodlogs?id=123
  if (req.method === 'DELETE') {
    try {
      const id = parseInt(req.query.id);
      if (isNaN(id)) return res.status(400).json({ error: 'Invalid ID' });
      const log = await FoodLog.findByPk(id);
      if (!log) return res.status(404).json({ error: 'Not found' });
      await log.destroy();
      return res.json({ message: 'Deleted' });
    } catch (err) {
      return res.status(500).json({ error: err.message });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
};