import axios from 'axios';

const API = axios.create({
  baseURL: 'http://localhost:5000/api'
});

// Food — supports FormData for photo upload
export const getFoodLogs = (date) => API.get(`/foodlogs?date=${date}`);

export const createFoodLog = (data, photoFile) => {
  const formData = new FormData();
  Object.entries(data).forEach(([key, val]) => formData.append(key, val));
  if (photoFile) formData.append('photo', photoFile);
  return API.post('/foodlogs', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  });
};

export const deleteFoodLog = (id) => API.delete(`/foodlogs/${id}`);

// Exercise
export const getExerciseLogs = (date) => API.get(`/exercises?date=${date}`);
export const createExerciseLog = (data) => API.post('/exercises', data);
export const deleteExerciseLog = (id) => API.delete(`/exercises/${id}`);

// Weekly recap
export const getWeeklyRecap = (startDate) => API.get(`/weekly?startDate=${startDate}`);