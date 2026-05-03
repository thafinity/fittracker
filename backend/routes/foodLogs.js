const express = require('express');
const router = express.Router();
const FoodLog = require('../models/FoodLog');

// GET all food logs (optionally filtered by date)
router.get('/', async (req, res) => {
  try {
    const { date } = req.query;
    const query = date ? { date } : {};
    const logs = await FoodLog.find(query).sort({ createdAt: -1 });
    res.json(logs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// CREATE a food log
router.post('/', async (req, res) => {
  try {
    const log = new FoodLog(req.body);
    const saved = await log.save();
    res.status(201).json(saved);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE a food log
router.delete('/:id', async (req, res) => {
  try {
    await FoodLog.findByIdAndDelete(req.params.id);
    res.json({ message: 'Food log deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
