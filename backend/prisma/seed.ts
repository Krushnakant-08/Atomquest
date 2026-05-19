import { PrismaClient, Role, GoalStatus, UoMType, AchievementStatus, CheckInPeriod } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding AtomQuest database...\n');

  // ──────────────────────────────────────────────
  // 1. Clean existing data (development only)
  // ──────────────────────────────────────────────
  console.log('  Cleaning existing data...');
  await prisma.notification.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.checkIn.deleteMany();
  await prisma.achievement.deleteMany();
  await prisma.sharedGoal.deleteMany();
  await prisma.goal.deleteMany();
  await prisma.goalSheet.deleteMany();
  await prisma.cycle.deleteMany();
  await prisma.thrustArea.deleteMany();
  await prisma.escalationRule.deleteMany();
  await prisma.user.deleteMany();

  // ──────────────────────────────────────────────
  // 2. Create Users
  // ──────────────────────────────────────────────
  console.log('  Creating users...');

  const adminUser = await prisma.user.create({
    data: {
      email: 'admin@demo.com',
      name: 'Admin User',
      role: 'ADMIN',
      department: 'Human Resources',
      passwordHash: await bcrypt.hash('admin123', 12),
    },
  });

  const manager1 = await prisma.user.create({
    data: {
      email: 'manager@demo.com',
      name: 'Riya Sharma',
      role: 'MANAGER',
      department: 'Engineering',
      passwordHash: await bcrypt.hash('manager123', 12),
    },
  });

  const manager2 = await prisma.user.create({
    data: {
      email: 'manager2@demo.com',
      name: 'Arjun Patel',
      role: 'MANAGER',
      department: 'Sales',
      passwordHash: await bcrypt.hash('manager123', 12),
    },
  });

  const emp1 = await prisma.user.create({
    data: {
      email: 'employee@demo.com',
      name: 'Karan Mehta',
      role: 'EMPLOYEE',
      department: 'Engineering',
      managerId: manager1.id,
      passwordHash: await bcrypt.hash('employee123', 12),
    },
  });

  const emp2 = await prisma.user.create({
    data: {
      email: 'emp2@demo.com',
      name: 'Priya Iyer',
      role: 'EMPLOYEE',
      department: 'Engineering',
      managerId: manager1.id,
      passwordHash: await bcrypt.hash('emp123', 12),
    },
  });

  const emp3 = await prisma.user.create({
    data: {
      email: 'emp3@demo.com',
      name: 'Sneha Reddy',
      role: 'EMPLOYEE',
      department: 'Sales',
      managerId: manager2.id,
      passwordHash: await bcrypt.hash('emp123', 12),
    },
  });

  const emp4 = await prisma.user.create({
    data: {
      email: 'emp4@demo.com',
      name: 'Vikram Singh',
      role: 'EMPLOYEE',
      department: 'Sales',
      managerId: manager2.id,
      passwordHash: await bcrypt.hash('emp123', 12),
    },
  });

  console.log(`  ✓ Created ${7} users (1 Admin, 2 Managers, 4 Employees)`);

  // ──────────────────────────────────────────────
  // 3. Create Thrust Areas
  // ──────────────────────────────────────────────
  console.log('  Creating thrust areas...');

  const thrustAreas = await Promise.all([
    prisma.thrustArea.create({ data: { name: 'Revenue Growth' } }),
    prisma.thrustArea.create({ data: { name: 'Customer Satisfaction' } }),
    prisma.thrustArea.create({ data: { name: 'Process Excellence' } }),
    prisma.thrustArea.create({ data: { name: 'Innovation & Technology' } }),
    prisma.thrustArea.create({ data: { name: 'People Development' } }),
  ]);

  console.log(`  ✓ Created ${thrustAreas.length} thrust areas`);

  // ──────────────────────────────────────────────
  // 4. Create Active Goal Cycle (FY 2025-26)
  // ──────────────────────────────────────────────
  console.log('  Creating goal cycle...');

  const cycle = await prisma.cycle.create({
    data: {
      year: 2025,
      goalOpenDate: new Date('2025-04-01'),
      q1OpenDate: new Date('2025-07-01'),
      q2OpenDate: new Date('2025-10-01'),
      q3OpenDate: new Date('2026-01-01'),
      q4OpenDate: new Date('2026-03-01'),
      isActive: true,
    },
  });

  console.log('  ✓ Created FY 2025-26 cycle (active)');

  // ──────────────────────────────────────────────
  // 5. Employee 1 — Submitted + Approved (Locked) with Q1 Actuals
  // ──────────────────────────────────────────────
  console.log('  Creating goal sheets...');

  const sheet1 = await prisma.goalSheet.create({
    data: {
      userId: emp1.id,
      cycleId: cycle.id,
      status: 'LOCKED',
      submittedAt: new Date('2025-04-15'),
      approvedAt: new Date('2025-04-18'),
      lockedAt: new Date('2025-04-18'),
    },
  });

  const goals1 = await Promise.all([
    prisma.goal.create({
      data: {
        goalSheetId: sheet1.id,
        thrustAreaId: thrustAreas[0].id, // Revenue Growth
        title: 'Increase quarterly sales revenue',
        description: 'Drive 20% revenue growth through new client acquisition and upselling.',
        uomType: 'NUMERIC_MIN',
        target: 500000,
        weightage: 30,
      },
    }),
    prisma.goal.create({
      data: {
        goalSheetId: sheet1.id,
        thrustAreaId: thrustAreas[1].id, // Customer Satisfaction
        title: 'Improve NPS score',
        description: 'Achieve customer Net Promoter Score of 85+',
        uomType: 'NUMERIC_MIN',
        target: 85,
        weightage: 20,
      },
    }),
    prisma.goal.create({
      data: {
        goalSheetId: sheet1.id,
        thrustAreaId: thrustAreas[2].id, // Process Excellence
        title: 'Reduce bug turnaround time',
        description: 'Bring average bug resolution time under 24 hours.',
        uomType: 'NUMERIC_MAX',
        target: 24,
        weightage: 25,
      },
    }),
    prisma.goal.create({
      data: {
        goalSheetId: sheet1.id,
        thrustAreaId: thrustAreas[3].id, // Innovation
        title: 'Launch internal developer tool',
        description: 'Ship the automated code review tool by Q2.',
        uomType: 'TIMELINE',
        target: 0,
        targetDate: new Date('2025-10-15'),
        weightage: 25,
      },
    }),
  ]);

  // Q1 Achievements for Employee 1
  await Promise.all([
    prisma.achievement.create({
      data: {
        goalId: goals1[0].id,
        period: 'Q1',
        actualValue: 420000,
        status: 'ON_TRACK',
        progressScore: 84,
      },
    }),
    prisma.achievement.create({
      data: {
        goalId: goals1[1].id,
        period: 'Q1',
        actualValue: 78,
        status: 'ON_TRACK',
        progressScore: 91.76,
      },
    }),
    prisma.achievement.create({
      data: {
        goalId: goals1[2].id,
        period: 'Q1',
        actualValue: 28,
        status: 'ON_TRACK',
        progressScore: 85.71,
      },
    }),
    prisma.achievement.create({
      data: {
        goalId: goals1[3].id,
        period: 'Q1',
        status: 'NOT_STARTED',
        progressScore: 0,
      },
    }),
  ]);

  console.log('  ✓ Employee 1 (Karan): 4 goals LOCKED with Q1 actuals');

  // ──────────────────────────────────────────────
  // 6. Employee 2 — Draft State (for live approval demo)
  // ──────────────────────────────────────────────

  const sheet2 = await prisma.goalSheet.create({
    data: {
      userId: emp2.id,
      cycleId: cycle.id,
      status: 'SUBMITTED',
      submittedAt: new Date('2025-04-20'),
    },
  });

  await Promise.all([
    prisma.goal.create({
      data: {
        goalSheetId: sheet2.id,
        thrustAreaId: thrustAreas[3].id,
        title: 'Build CI/CD pipeline for microservices',
        description: 'Automate deployment pipeline for all 5 microservices.',
        uomType: 'TIMELINE',
        target: 0,
        targetDate: new Date('2025-09-30'),
        weightage: 35,
      },
    }),
    prisma.goal.create({
      data: {
        goalSheetId: sheet2.id,
        thrustAreaId: thrustAreas[2].id,
        title: 'Reduce deployment failures',
        description: 'Bring deployment failure rate to zero.',
        uomType: 'ZERO_BASED',
        target: 0,
        weightage: 30,
      },
    }),
    prisma.goal.create({
      data: {
        goalSheetId: sheet2.id,
        thrustAreaId: thrustAreas[4].id,
        title: 'Mentor 2 junior developers',
        description: 'Conduct weekly 1:1 mentoring sessions with two new joiners.',
        uomType: 'NUMERIC_MIN',
        target: 40,
        weightage: 35,
      },
    }),
  ]);

  console.log('  ✓ Employee 2 (Priya): 3 goals SUBMITTED (ready for approval demo)');

  // ──────────────────────────────────────────────
  // 7. Employee 3 — Draft state
  // ──────────────────────────────────────────────

  const sheet3 = await prisma.goalSheet.create({
    data: {
      userId: emp3.id,
      cycleId: cycle.id,
      status: 'DRAFT',
    },
  });

  await Promise.all([
    prisma.goal.create({
      data: {
        goalSheetId: sheet3.id,
        thrustAreaId: thrustAreas[0].id,
        title: 'Onboard 15 enterprise clients',
        description: 'Acquire 15 new enterprise accounts in Q1-Q2.',
        uomType: 'NUMERIC_MIN',
        target: 15,
        weightage: 40,
      },
    }),
    prisma.goal.create({
      data: {
        goalSheetId: sheet3.id,
        thrustAreaId: thrustAreas[1].id,
        title: 'Achieve 95% client retention',
        description: 'Maintain high client retention rate through proactive engagement.',
        uomType: 'NUMERIC_MIN',
        target: 95,
        weightage: 35,
      },
    }),
    prisma.goal.create({
      data: {
        goalSheetId: sheet3.id,
        thrustAreaId: thrustAreas[4].id,
        title: 'Complete sales leadership program',
        description: 'Finish all 6 modules of the internal leadership certification.',
        uomType: 'NUMERIC_MIN',
        target: 6,
        weightage: 25,
      },
    }),
  ]);

  console.log('  ✓ Employee 3 (Sneha): 3 goals DRAFT');

  // ──────────────────────────────────────────────
  // 8. Manager Check-in for Employee 1, Q1
  // ──────────────────────────────────────────────

  await prisma.checkIn.create({
    data: {
      managerId: manager1.id,
      employeeId: emp1.id,
      period: 'Q1',
      comment: 'Good progress on revenue target. NPS needs more focus — plan customer engagement workshop. Bug TAT is improving, keep pushing. Dev tool project hasn\'t started yet — prioritize planning.',
    },
  });

  console.log('  ✓ Manager check-in: Q1 for Karan (by Riya)');

  // ──────────────────────────────────────────────
  // 9. Escalation Rules
  // ──────────────────────────────────────────────

  await Promise.all([
    prisma.escalationRule.create({
      data: {
        trigger: 'GOAL_NOT_SUBMITTED',
        thresholdDays: 14,
        notifyEmployee: true,
        notifyManager: true,
        notifyHR: false,
      },
    }),
    prisma.escalationRule.create({
      data: {
        trigger: 'GOAL_NOT_APPROVED',
        thresholdDays: 7,
        notifyEmployee: false,
        notifyManager: true,
        notifyHR: true,
      },
    }),
    prisma.escalationRule.create({
      data: {
        trigger: 'CHECKIN_MISSED',
        thresholdDays: 10,
        notifyEmployee: true,
        notifyManager: true,
        notifyHR: false,
      },
    }),
  ]);

  console.log('  ✓ Created 3 escalation rules');

  // ──────────────────────────────────────────────
  // 10. Sample Notifications
  // ──────────────────────────────────────────────

  await Promise.all([
    prisma.notification.create({
      data: {
        userId: manager1.id,
        type: 'GOAL_SUBMITTED',
        message: 'Priya Iyer has submitted their goals for review.',
        deepLink: `/manager/approve/${sheet2.id}`,
      },
    }),
    prisma.notification.create({
      data: {
        userId: emp1.id,
        type: 'GOAL_APPROVED',
        message: 'Your goals have been approved and locked.',
        deepLink: `/employee/goals/${sheet1.id}`,
        isRead: true,
      },
    }),
  ]);

  console.log('  ✓ Created sample notifications');

  // ──────────────────────────────────────────────
  // Summary
  // ──────────────────────────────────────────────
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('🎉 Seed completed successfully!\n');
  console.log('  Demo Credentials:');
  console.log('  ┌──────────┬───────────────────┬─────────────┐');
  console.log('  │ Role     │ Email             │ Password    │');
  console.log('  ├──────────┼───────────────────┼─────────────┤');
  console.log('  │ Admin    │ admin@demo.com    │ admin123    │');
  console.log('  │ Manager  │ manager@demo.com  │ manager123  │');
  console.log('  │ Employee │ employee@demo.com │ employee123 │');
  console.log('  │ Employee │ emp2@demo.com     │ emp123      │');
  console.log('  └──────────┴───────────────────┴─────────────┘');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
