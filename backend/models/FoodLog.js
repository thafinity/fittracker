const mongoose = require('mongoose');

const foodLogSchema = new mongoose.Schema({
  name: { type: String, required: true },
  calories: { type: Number, required: true },
  protein: { type: Number, default: 0 },
  carbs: { type: Number, default: 0 },
  fat: { type: Number, default: 0 },
  mealType: { 
    type: String, 
    enum: ['breakfast', 'lunch', 'dinner', 'snack'], 
    default: 'snack' 
  },
  date: { type: String, required: true }, // YYYY-MM-DD format
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('FoodLog', foodLogSchema);
