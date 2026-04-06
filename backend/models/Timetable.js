const mongoose = require('mongoose');

const TimetableEntry = new mongoose.Schema({
  subject: { type: String, required: true },
  start: { type: Date, required: true },
  end: { type: Date, required: true },
  goal: { type: mongoose.Schema.Types.ObjectId, ref: 'StudyGoal' },
  completed: { type: Boolean, default: false },
  autoScheduled: { type: Boolean, default: false }
});

const TimetableSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  entries: [TimetableEntry]
}, { timestamps: true });

module.exports = mongoose.model('Timetable', TimetableSchema);
