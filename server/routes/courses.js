const express = require('express');
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const { authMiddleware, requireAdmin } = require('../middleware/auth');

const router = express.Router();

async function attachEnrollmentCounts(courses) {
  const ids = courses.map((c) => c._id);
  const counts = await Enrollment.aggregate([
    { $match: { course: { $in: ids } } },
    { $group: { _id: '$course', count: { $sum: 1 } } },
  ]);
  const map = new Map(counts.map((c) => [c._id.toString(), c.count]));
  return courses.map((c) => {
    const doc = c.toObject ? c.toObject() : c;
    return {
      ...doc,
      enrolledCount: map.get(c._id.toString()) || 0,
      spotsLeft: Math.max(0, doc.capacity - (map.get(c._id.toString()) || 0)),
    };
  });
}

router.get('/', async (_req, res) => {
  try {
    const list = await Course.find().sort({ code: 1 });
    const withCounts = await attachEnrollmentCounts(list);
    res.json(withCounts);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to list courses' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) return res.status(404).json({ error: 'Course not found' });
    const [withCount] = await attachEnrollmentCounts([course]);
    res.json(withCount);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to load course' });
  }
});

router.post('/', authMiddleware(true), requireAdmin, async (req, res) => {
  try {
    const { code, title, description, instructor, capacity, term } = req.body || {};
    if (!code || !title || !instructor || capacity == null) {
      return res.status(400).json({ error: 'code, title, instructor, and capacity are required' });
    }
    const course = await Course.create({
      code,
      title,
      description: description || '',
      instructor,
      capacity: Number(capacity),
      term: term || 'Fall 2026',
    });
    res.status(201).json(course);
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ error: 'Course code already exists' });
    console.error(err);
    res.status(500).json({ error: 'Failed to create course' });
  }
});

router.put('/:id', authMiddleware(true), requireAdmin, async (req, res) => {
  try {
    const { title, description, instructor, capacity, term, code } = req.body || {};
    const course = await Course.findById(req.params.id);
    if (!course) return res.status(404).json({ error: 'Course not found' });

    if (code != null) course.code = code;
    if (title != null) course.title = title;
    if (description != null) course.description = description;
    if (instructor != null) course.instructor = instructor;
    if (capacity != null) course.capacity = Number(capacity);
    if (term != null) course.term = term;

    await course.save();
    res.json(course);
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ error: 'Course code already exists' });
    console.error(err);
    res.status(500).json({ error: 'Failed to update course' });
  }
});

router.delete('/:id', authMiddleware(true), requireAdmin, async (req, res) => {
  try {
    const course = await Course.findByIdAndDelete(req.params.id);
    if (!course) return res.status(404).json({ error: 'Course not found' });
    await Enrollment.deleteMany({ course: course._id });
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete course' });
  }
});

module.exports = router;
