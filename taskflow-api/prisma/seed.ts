import { PrismaClient, Role, TaskStatus, Priority } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Clean existing data
  await prisma.task.deleteMany();
  await prisma.projectMember.deleteMany();
  await prisma.project.deleteMany();
  await prisma.refreshToken.deleteMany();
  await prisma.user.deleteMany();

  // Create demo user
  const passwordHash = await bcrypt.hash('password123', 10);
  const demoUser = await prisma.user.create({
    data: {
      email: 'demo@taskflow.dev',
      name: 'Demo User',
      passwordHash,
    },
  });

  // Create second user
  const secondUser = await prisma.user.create({
    data: {
      email: 'alice@taskflow.dev',
      name: 'Alice Johnson',
      passwordHash,
    },
  });

  // Create projects
  const project1 = await prisma.project.create({
    data: {
      name: 'Website Redesign',
      description: 'Complete overhaul of the company website with modern design',
      ownerId: demoUser.id,
    },
  });

  const project2 = await prisma.project.create({
    data: {
      name: 'Mobile App',
      description: 'Cross-platform mobile application for task management',
      ownerId: demoUser.id,
    },
  });

  // Add members
  await prisma.projectMember.create({
    data: { projectId: project1.id, userId: demoUser.id, role: Role.OWNER },
  });

  await prisma.projectMember.create({
    data: { projectId: project1.id, userId: secondUser.id, role: Role.ADMIN },
  });

  await prisma.projectMember.create({
    data: { projectId: project2.id, userId: demoUser.id, role: Role.OWNER },
  });

  // Create tasks for project 1
  const tasks = [
    {
      projectId: project1.id,
      createdById: demoUser.id,
      assigneeId: demoUser.id,
      title: 'Design new landing page',
      description: 'Create mockups for the new landing page with modern design patterns',
      status: TaskStatus.IN_PROGRESS,
      priority: Priority.HIGH,
      position: 1,
    },
    {
      projectId: project1.id,
      createdById: demoUser.id,
      assigneeId: secondUser.id,
      title: 'Implement responsive navbar',
      description: 'Build mobile-first responsive navigation component',
      status: TaskStatus.TODO,
      priority: Priority.MEDIUM,
      position: 2,
    },
    {
      projectId: project1.id,
      createdById: demoUser.id,
      assigneeId: demoUser.id,
      title: 'Set up CI/CD pipeline',
      description: 'Configure GitHub Actions for automated testing and deployment',
      status: TaskStatus.DONE,
      priority: Priority.HIGH,
      position: 3,
    },
    {
      projectId: project1.id,
      createdById: secondUser.id,
      assigneeId: secondUser.id,
      title: 'Write API documentation',
      description: 'Document all API endpoints with examples',
      status: TaskStatus.TODO,
      priority: Priority.LOW,
      position: 4,
    },
    {
      projectId: project1.id,
      createdById: demoUser.id,
      title: 'Performance audit',
      description: 'Run Lighthouse audit and optimize critical rendering path',
      status: TaskStatus.CANCELLED,
      priority: Priority.MEDIUM,
      position: 5,
    },
  ];

  for (const task of tasks) {
    await prisma.task.create({ data: task });
  }

  // Create tasks for project 2
  await prisma.task.create({
    data: {
      projectId: project2.id,
      createdById: demoUser.id,
      assigneeId: demoUser.id,
      title: 'Set up React Native project',
      description: 'Initialize React Native with TypeScript and configure navigation',
      status: TaskStatus.IN_PROGRESS,
      priority: Priority.HIGH,
      position: 1,
    },
  });

  await prisma.task.create({
    data: {
      projectId: project2.id,
      createdById: demoUser.id,
      title: 'Design app wireframes',
      description: 'Create low-fidelity wireframes for all main screens',
      status: TaskStatus.TODO,
      priority: Priority.MEDIUM,
      position: 2,
    },
  });

  console.log('✅ Seed completed successfully');
  console.log(`   - Users: 2 (demo@taskflow.dev, alice@taskflow.dev)`);
  console.log(`   - Projects: 2`);
  console.log(`   - Tasks: 7`);
  console.log(`   - Password for all users: password123`);
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
