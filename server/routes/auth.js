const express = require('express');
const jwt = require('jsonwebtoken');
const Student = require('../models/Student');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

function issueToken(student) {
  return jwt.sign({ sub: student._id.toString(), role: student.role }, process.env.JWT_SECRET, {
    expiresIn: '7d',
  });
}

router.post('/register', async (req, res) => {
  try {
    const { email, password, fullName } = req.body || {};
    if (!email || !password || !fullName) {
      return res.status(400).json({ error: 'Email, password, and full name are required' });
    }

    const existing = await Student.findOne({ email: email.toLowerCase().trim() });
    if (existing) return res.status(409).json({ error: 'Email already registered' });

    const adminList = (process.env.ADMIN_EMAILS || '')
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    const role = adminList.includes(email.toLowerCase().trim()) ? 'admin' : 'student';

    const passwordHash = await Student.hashPassword(password);
    const student = await Student.create({
      email: email.toLowerCase().trim(),
      passwordHash,
      fullName: fullName.trim(),
      role,
    });

    const token = issueToken(student);
    res.status(201).json({ token, user: student.toSafeJSON() });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Registration failed' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const student = await Student.findOne({ email: email.toLowerCase().trim() });
    if (!student) return res.status(401).json({ error: 'Invalid email or password' });

    const ok = await student.comparePassword(password);
    if (!ok) return res.status(401).json({ error: 'Invalid email or password' });

    const token = issueToken(student);
    res.json({ token, user: student.toSafeJSON() });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Login failed' });
  }
});

router.get('/me', authMiddleware(true), (req, res) => {
  res.json({ user: req.user.toSafeJSON() });
});

module.exports = router;
