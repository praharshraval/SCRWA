const mongoose = require('mongoose');

const courseSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, trim: true, uppercase: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '', trim: true },
    instructor: { type: String, required: true, trim: true },
    capacity: { type: Number, required: true, min: 1 },
    term: { type: String, default: 'Fall 2026', trim: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Course', courseSchema);
