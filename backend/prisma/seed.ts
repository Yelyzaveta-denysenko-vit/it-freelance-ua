import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // Skills
  const skillsData = [
    // Frontend
    { name: 'React', category: 'Frontend' }, { name: 'Vue.js', category: 'Frontend' },
    { name: 'Angular', category: 'Frontend' }, { name: 'Next.js', category: 'Frontend' },
    { name: 'TypeScript', category: 'Frontend' }, { name: 'JavaScript', category: 'Frontend' },
    { name: 'Tailwind CSS', category: 'Frontend' }, { name: 'Figma', category: 'Frontend' },
    // Backend
    { name: 'Node.js', category: 'Backend' }, { name: 'Python', category: 'Backend' },
    { name: 'PHP', category: 'Backend' }, { name: 'Java', category: 'Backend' },
    { name: 'Go', category: 'Backend' }, { name: 'Express.js', category: 'Backend' },
    { name: 'Django', category: 'Backend' }, { name: 'FastAPI', category: 'Backend' },
    // Database
    { name: 'PostgreSQL', category: 'Database' }, { name: 'MySQL', category: 'Database' },
    { name: 'MongoDB', category: 'Database' }, { name: 'Redis', category: 'Database' },
    // Mobile
    { name: 'React Native', category: 'Mobile' }, { name: 'Flutter', category: 'Mobile' },
    { name: 'Swift', category: 'Mobile' }, { name: 'Kotlin', category: 'Mobile' },
    // DevOps
    { name: 'Docker', category: 'DevOps' }, { name: 'Kubernetes', category: 'DevOps' },
    { name: 'AWS', category: 'DevOps' }, { name: 'CI/CD', category: 'DevOps' },
    // QA
    { name: 'Manual QA', category: 'QA' }, { name: 'Automation QA', category: 'QA' },
    { name: 'Cypress', category: 'QA' }, { name: 'Playwright', category: 'QA' },
    // Other
    { name: 'WordPress', category: 'CMS' }, { name: 'Shopify', category: 'CMS' },
    { name: 'GraphQL', category: 'API' }, { name: 'REST API', category: 'API' },
  ];

  for (const skill of skillsData) {
    await prisma.skill.upsert({
      where: { name: skill.name },
      update: {},
      create: skill,
    });
  }
  console.log(`${skillsData.length} skills created`);

  // Demo users
  const clientPwd = await bcrypt.hash('demo12345', 12);
  const freePwd = await bcrypt.hash('demo12345', 12);

  const client = await prisma.user.upsert({
    where: { email: 'client@demo.com' },
    update: {},
    create: {
      email: 'client@demo.com',
      passwordHash: clientPwd,
      name: 'Іван Замовник',
      role: 'CLIENT',
    },
  });

  const freelancer = await prisma.user.upsert({
    where: { email: 'freelancer@demo.com' },
    update: {},
    create: {
      email: 'freelancer@demo.com',
      passwordHash: freePwd,
      name: 'Оля Фрілансер',
      role: 'FREELANCER',
      freelancerProfile: {
        create: {
          bio: 'Full-stack розробник з 5 роками досвіду. Спеціалізуюсь на React + Node.js. Маю досвід у стартапах та великих проектах.',
          hourlyRate: 800,
          rating: 4.8,
          reviewCount: 12,
          isVerified: true,
        },
      },
    },
  });

  // Add skills to freelancer
  const reactSkill = await prisma.skill.findUnique({ where: { name: 'React' } });
  const nodeSkill = await prisma.skill.findUnique({ where: { name: 'Node.js' } });
  const tsSkill = await prisma.skill.findUnique({ where: { name: 'TypeScript' } });
  const pgSkill = await prisma.skill.findUnique({ where: { name: 'PostgreSQL' } });

  const fp = await prisma.freelancerProfile.findUnique({ where: { userId: freelancer.id } });
  if (fp && reactSkill && nodeSkill && tsSkill && pgSkill) {
    for (const skill of [reactSkill, nodeSkill, tsSkill, pgSkill]) {
      await prisma.freelancerSkill.upsert({
        where: { freelancerId_skillId: { freelancerId: fp.id, skillId: skill.id } },
        update: {},
        create: { freelancerId: fp.id, skillId: skill.id, level: 'EXPERT' },
      });
    }
  }

  // Demo order
  if (reactSkill && nodeSkill) {
    await prisma.order.upsert({
      where: { id: 'demo-order-1' },
      update: {},
      create: {
        id: 'demo-order-1',
        title: 'Розробка SaaS-платформи для управління проектами',
        description: 'Потрібен досвідчений Full-stack розробник для створення веб-платформи управління проектами. Функціонал: реєстрація, Kanban-дошка, чат в реальному часі, звіти, інтеграція з Google Calendar.\n\nСтек: React + Node.js + PostgreSQL. Є готовий дизайн у Figma.',
        budget: 35000,
        isHourly: false,
        deadline: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
        clientId: client.id,
        skills: { create: [{ skillId: reactSkill.id }, { skillId: nodeSkill.id }] },
      },
    });
  }

  console.log('Demo users and order created');
  console.log('   client@demo.com / demo12345');
  console.log('   freelancer@demo.com / demo12345');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
