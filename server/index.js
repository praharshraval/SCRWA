require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const { connectDb } = require('./config/db');
const authRoutes = require('./routes/auth');
const courseRoutes = require('./routes/courses');
const enrollmentRoutes = require('./routes/enrollments');
const Course = require('./models/Course');

const PORT = Number(process.env.PORT) || 3000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/course_registration';

async function seedSampleCourses() {
  const samples = [
    {
      code: 'CS101',
      title: 'Introduction to Computer Science',
      description: 'Algorithms, data representation, and problem solving.',
      instructor: 'Dr. Jane Smith',
      capacity: 40,
      term: 'Fall 2026',
    },
    {
      code: 'MATH201',
      title: 'Calculus II',
      description: 'Integration techniques and series.',
      instructor: 'Prof. Alan Rivera',
      capacity: 35,
      term: 'Fall 2026',
    },
    {
      code: 'ENG105',
      title: 'Composition & Rhetoric',
      description: 'Academic writing and critical reading.',
      instructor: 'Dr. Maria Chen',
      capacity: 28,
      term: 'Fall 2026',
    },
    {
      code: 'PHYS150',
      title: 'Physics for Scientists I',
      description: 'Mechanics, waves, and thermodynamics with lab component.',
      instructor: 'Dr. Ken Okonkwo',
      capacity: 32,
      term: 'Fall 2026',
    },
    {
      code: 'CHEM110',
      title: 'General Chemistry I',
      description: 'Atomic structure, bonding, and stoichiometry.',
      instructor: 'Prof. Elena Varga',
      capacity: 45,
      term: 'Fall 2026',
    },
    {
      code: 'BIO120',
      title: 'Cell Biology & Genetics',
      description: 'Cell structure, DNA replication, and Mendelian genetics.',
      instructor: 'Dr. Samir Patel',
      capacity: 36,
      term: 'Fall 2026',
    },
    {
      code: 'HIST220',
      title: 'Modern World History',
      description: 'Global events and movements from 1800 to present.',
      instructor: 'Prof. Avery Brooks',
      capacity: 50,
      term: 'Fall 2026',
    },
    {
      code: 'PSY101',
      title: 'Introduction to Psychology',
      description: 'Cognition, development, and behavioral science fundamentals.',
      instructor: 'Dr. Lena Frost',
      capacity: 120,
      term: 'Fall 2026',
    },
    {
      code: 'BUS301',
      title: 'Organizational Behavior',
      description: 'Teams, leadership, and culture in modern organizations.',
      instructor: 'Prof. Jordan Hale',
      capacity: 42,
      term: 'Fall 2026',
    },
    {
      code: 'ART205',
      title: 'Digital Design Foundations',
      description: 'Visual hierarchy, typography, and interface mockups.',
      instructor: 'Morgan Reyes',
      capacity: 22,
      term: 'Fall 2026',
    },
  ];

  const codes = samples.map((s) => s.code);
  const existing = await Course.find({ code: { $in: codes } }).select('code').lean();
  const have = new Set(existing.map((e) => e.code));
  const toInsert = samples.filter((s) => !have.has(s.code));
  if (toInsert.length) {
    await Course.insertMany(toInsert);
    console.log(`Seeded ${toInsert.length} sample course(s).`);
  }
}

async function main() {
  if (!process.env.JWT_SECRET) {
    console.warn('Warning: JWT_SECRET is not set. Using insecure default for development.');
    process.env.JWT_SECRET = 'dev-only-change-me';
  }

  await connectDb(MONGODB_URI);
  console.log('MongoDB connected.');
  await seedSampleCourses();

  const app = express();
  app.use(cors());
  app.use(express.json());

  app.use('/api/auth', authRoutes);
  app.use('/api/courses', courseRoutes);
  app.use('/api/enrollments', enrollmentRoutes);

  const publicDir = path.join(__dirname, '..', 'public');
  app.get(['/browse.html', '/browse'], (_req, res) => {
    res.redirect(302, '/index.html');
  });
  app.use(express.static(publicDir));

  app.listen(PORT, () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

main().catch((err) => {
  console.error(err);
  if (
    err &&
    (err.name === 'MongoServerSelectionError' ||
      err.name === 'MongooseServerSelectionError' ||
      err.message?.includes('connect'))
  ) {
    console.error(
      '\nCould not reach MongoDB. Start MongoDB locally, or set MONGODB_URI in .env to your Atlas connection string.\n'
    );
  }
  process.exit(1);
});
