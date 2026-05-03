const express = require('express');
const router = express.Router();
const ExerciseLog = require('../models/ExerciseLog');

// GET all exercise logs (optionally filtered by date)
router.get('/', async (req, res) => {
  try {
    const { date } = req.query;
    const query = date ? { date } : {};
    const logs = await ExerciseLog.find(query).sort({ createdAt: -1 });
    res.json(logs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// CREATE an exercise log
router.post('/', async (req, res) => {
  try {
    const log = new ExerciseLog(req.body);
    const saved = await log.save();
    res.status(201).json(saved);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE an exercise log
router.delete('/:id', async (req, res) => {
  try {
    await ExerciseLog.findByIdAndDelete(req.params.id);
    res.json({ message: 'Exercise log deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
