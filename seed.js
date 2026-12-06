require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const Student = require('./models/Student');

const DEMO_USERS = [
  {
    name: 'System Admin',
    email: 'admin@demo.com',
    password: 'Admin@123',
    role: 'admin',
  },
  {
    name: 'Department Staff',
    email: 'staff@demo.com',
    password: 'Staff@123',
    role: 'staff',
  },
];

const SUBJECT_POOL = ['DBMS', 'CN', 'OS', 'AI', 'SE'];

const STUDENT_NAMES = [
  'Aarav Sharma',
  'Ananya Rao',
  'Rohan Kulkarni',
  'Diya Menon',
  'Vivaan Deshmukh',
  'Ishita Verma',
  'Karthik Hegde',
  'Sneha Iyer',
  'Aditya Joshi',
  'Priya Nair',
  'Siddharth Gowda',
  'Kavya Bhat',
  'Arjun Reddy',
  'Neha Patil',
  'Pranav Shetty',
  'Tanvi Kapoor',
  'Nikhil Gupta',
  'Meghna Krishnan',
  'Varun Kamath',
  'Riya Chatterjee',
  'Devansh Tiwari',
  'Pooja Agarwal',
  'Harshvardhan Singh',
  'Shruti Bansal',
  'Akash Mishra',
  'Nandini Murthy',
  'Yashwanth Kumar',
  'Aditi Saxena',
  'Gaurav Pillai',
  'Bhavana Srinivasan',
];

// Deterministic realistic scores & marks count per student so seed is reproducible
function buildMarks(index) {
  const subjectCount = 3 + (index % 3); // 3, 4, or 5 subjects
  const marks = [];
  for (let j = 0; j < subjectCount; j++) {
    const subject = SUBJECT_POOL[(index + j) % SUBJECT_POOL.length];
    const score = 52 + ((index * 11 + j * 17) % 47); // 52..98
    marks.push({ subject, score });
  }
  return marks;
}

function buildDemoStudents() {
  const baseDate = new Date('2025-08-01T09:00:00.000Z').getTime();
  return STUDENT_NAMES.map((name, idx) => {
    const num = String(idx + 1).padStart(3, '0');
    const slug = name.toLowerCase().replace(/\s+/g, '.');
    return {
      name,
      rollNumber: `1AT22IS${num}`,
      email: `${slug}@ise.edu.in`,
      marks: buildMarks(idx),
      enrolledAt: new Date(baseDate + idx * 86400000),
      isActive: idx % 6 !== 5,
    };
  });
}

async function seedDatabase() {
  let usersCreated = 0;
  for (const userData of DEMO_USERS) {
    const existing = await User.findOne({ email: userData.email });
    if (!existing) {
      await User.create(userData);
      usersCreated++;
    }
  }

  const demoStudents = buildDemoStudents();
  const existingStudents = await Student.find(
    { rollNumber: { $in: demoStudents.map((s) => s.rollNumber) } },
    { rollNumber: 1 }
  ).lean();
  const existingRolls = new Set(existingStudents.map((s) => s.rollNumber));

  const missingStudents = demoStudents.filter(
    (s) => !existingRolls.has(s.rollNumber)
  );
  if (missingStudents.length > 0) {
    await Student.insertMany(missingStudents);
  }

  return {
    usersCreated,
    studentsCreated: missingStudents.length,
  };
}

if (require.main === module) {
  (async () => {
    const uri = process.env.MONGODB_URI;
    if (!uri) {
      console.error(
        'MONGODB_URI is not set in .env. Set MONGODB_URI to seed a persistent database, or run `npm start` in development to auto-seed the in-memory database.'
      );
      process.exit(1);
    }
    try {
      await mongoose.connect(uri);
      const result = await seedDatabase();
      console.log(
        `Seed complete: ${result.usersCreated} users created, ${result.studentsCreated} students created.`
      );
      await mongoose.disconnect();
      process.exit(0);
    } catch (err) {
      console.error('Seed failed:', err);
      process.exit(1);
    }
  })();
}

module.exports = { seedDatabase };
