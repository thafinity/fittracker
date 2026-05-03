const mongoose = require('mongoose');

const exerciseLogSchema = new mongoose.Schema({
  name: { type: String, required: true },
  duration: { type: Number, required: true }, // in minutes
  caloriesBurned: { type: Number, required: true },
  category: { 
    type: String, 
    enum: ['cardio', 'strength', 'flexibility', 'sports', 'other'], 
    default: 'other' 
  },
  date: { type: String, required: true }, // YYYY-MM-DD format
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('ExerciseLog', exerciseLogSchema);
