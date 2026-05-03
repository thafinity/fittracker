const { Sequelize, DataTypes } = require('sequelize');

const sequelize = new Sequelize(process.env.DATABASE_URL, {
  dialect: 'postgres',
  dialectOptions: {
    ssl: {
      require: true,
      rejectUnauthorized: false, // required for Neon
    }
  },
  logging: false,
});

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

const ExerciseLog = sequelize.define('ExerciseLog', {
  name:           { type: DataTypes.STRING,   allowNull: false },
  duration:       { type: DataTypes.INTEGER,  allowNull: false },
  caloriesBurned: { type: DataTypes.INTEGER,  allowNull: false },
  category:       { type: DataTypes.STRING,   defaultValue: 'cardio' },
  date:           { type: DataTypes.DATEONLY, allowNull: false },
});

const syncDB = async () => {
  await sequelize.authenticate();
  await sequelize.sync({ alter: true });
};

module.exports = { sequelize, FoodLog, ExerciseLog, syncDB };
