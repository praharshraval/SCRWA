const express = require('express');
const Enrollment = require('../models/Enrollment');
const Course = require('../models/Course');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

router.get('/mine', authMiddleware(true), async (req, res) => {
  try {
    const rows = await Enrollment.find({ student: req.user._id })
      .populate('course')
      .sort({ createdAt: -1 });
    res.json(
      rows.map((e) => ({
        id: e._id.toString(),
        enrolledAt: e.createdAt,
        course: e.course,
      }))
    );
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to load enrollments' });
  }
});

router.post('/', authMiddleware(true), async (req, res) => {
  try {
    const { courseId } = req.body || {};
    if (!courseId) return res.status(400).json({ error: 'courseId is required' });

    const course = await Course.findById(courseId);
    if (!course) return res.status(404).json({ error: 'Course not found' });

    const count = await Enrollment.countDocuments({ course: course._id });
    if (count >= course.capacity) {
      return res.status(409).json({ error: 'Course is full' });
    }

    const enrollment = await Enrollment.create({
      student: req.user._id,
      course: course._id,
    });
    await enrollment.populate('course');
    res.status(201).json({
      id: enrollment._id.toString(),
      enrolledAt: enrollment.createdAt,
      course: enrollment.course,
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ error: 'Already enrolled in this course' });
    }
    console.error(err);
    res.status(500).json({ error: 'Enrollment failed' });
  }
});

router.delete('/:id', authMiddleware(true), async (req, res) => {
  try {
    const enrollment = await Enrollment.findOne({
      _id: req.params.id,
      student: req.user._id,
    });
    if (!enrollment) return res.status(404).json({ error: 'Enrollment not found' });
    await enrollment.deleteOne();
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to drop course' });
  }
});

module.exports = router;
