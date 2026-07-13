// utils/seed.js
// Run with: npm run seed
// Creates an admin account (and, optionally, demo data) for first-time setup.

require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Project = require('../models/Project');
const Task = require('../models/Task');

const run = async () => {
  await connectDB();

  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@taskflow.com').toLowerCase();
  const existingAdmin = await User.findOne({ email: adminEmail });

  let admin = existingAdmin;
  if (!admin) {
    admin = await User.create({
      name: process.env.ADMIN_NAME || 'Super Admin',
      username: 'admin',
      email: adminEmail,
      password: process.env.ADMIN_PASSWORD || 'ChangeMe123!',
      role: 'admin',
    });
    console.log(`✅ Admin account created: ${admin.email}`);
  } else {
    console.log(`ℹ️  Admin account already exists: ${admin.email}`);
  }

  const demoCount = await Project.countDocuments();
  if (demoCount === 0) {
    const demoMember = await User.create({
      name: 'Ayesha Khan',
      username: 'ayesha',
      email: 'ayesha@taskflow.com',
      password: 'Demo123!',
      role: 'member',
      jobTitle: 'UI/UX Designer',
    });

    const project = await Project.create({
      name: 'Website Redesign',
      description: 'Redesign the marketing website with a modern, conversion-focused layout.',
      icon: '🎨',
      color: '#4361ee',
      owner: admin._id,
      members: [
        { user: admin._id, role: 'owner' },
        { user: demoMember._id, role: 'member' },
      ],
      deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    });

    await Task.create([
      {
        title: 'Design new homepage hero section',
        description: 'Explore 3 hero concepts with royal blue + navy palette.',
        project: project._id,
        column: 'To Do',
        priority: 'High',
        assignees: [demoMember._id],
        createdBy: admin._id,
        dueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
        labels: ['design', 'homepage'],
      },
      {
        title: 'Set up MongoDB Atlas cluster',
        description: 'Provision the production cluster and configure network access.',
        project: project._id,
        column: 'In Progress',
        priority: 'Urgent',
        assignees: [admin._id],
        createdBy: admin._id,
        dueDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
        labels: ['backend', 'infra'],
      },
      {
        title: 'Write API documentation',
        project: project._id,
        column: 'Review',
        priority: 'Medium',
        createdBy: admin._id,
        assignees: [admin._id],
      },
      {
        title: 'Kickoff meeting notes',
        project: project._id,
        column: 'Completed',
        priority: 'Low',
        createdBy: admin._id,
        isCompleted: true,
        completedAt: new Date(),
      },
    ]);

    console.log('✅ Demo project and tasks seeded.');
  }

  console.log('🌱 Seeding complete.');
  await mongoose.connection.close();
  process.exit(0);
};

run().catch((err) => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});
