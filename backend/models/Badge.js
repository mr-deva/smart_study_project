const mongoose = require('mongoose');

const BadgeSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  description: { type: String },
  icon: { type: String },
  criteria: { type: Object, default: {} }
}, { timestamps: true });

module.exports = mongoose.model('Badge', BadgeSchema);
