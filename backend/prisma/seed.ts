import { PrismaClient, Role, ApprovalLevel, AssetStatus, AssetEventType } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main(): Promise<void> {
  console.log('Seeding database...');

  const passwordHash = await bcrypt.hash('Password@123', 10);

  const engineering = await prisma.department.upsert({
    where: { name: 'Engineering' },
    update: {},
    create: { name: 'Engineering' },
  });
  const finance = await prisma.department.upsert({
    where: { name: 'Finance' },
    update: {},
    create: { name: 'Finance' },
  });
  const sales = await prisma.department.upsert({
    where: { name: 'Sales' },
    update: {},
    create: { name: 'Sales' },
  });

  const admin = await prisma.user.upsert({
    where: { email: 'admin@mis.local' },
    update: {},
    create: {
      employeeCode: 'EMP-0001',
      fullName: 'System Administrator',
      email: 'admin@mis.local',
      passwordHash,
      roles: [Role.ADMIN],
      departmentId: engineering.id,
    },
  });

  const financeUser = await prisma.user.upsert({
    where: { email: 'finance@mis.local' },
    update: {},
    create: {
      employeeCode: 'EMP-0002',
      fullName: 'Priya Finance',
      email: 'finance@mis.local',
      passwordHash,
      roles: [Role.FINANCE],
      departmentId: finance.id,
    },
  });

  const l2Approver = await prisma.user.upsert({
    where: { email: 'l2approver@mis.local' },
    update: {},
    create: {
      employeeCode: 'EMP-0003',
      fullName: 'Rajesh L2 Approver',
      email: 'l2approver@mis.local',
      passwordHash,
      roles: [Role.L2_APPROVER],
      departmentId: finance.id,
    },
  });

  const l1Approver = await prisma.user.upsert({
    where: { email: 'l1approver@mis.local' },
    update: {},
    create: {
      employeeCode: 'EMP-0004',
      fullName: 'Anita L1 Approver',
      email: 'l1approver@mis.local',
      passwordHash,
      roles: [Role.L1_APPROVER],
      departmentId: engineering.id,
      l2ApproverId: l2Approver.id,
    },
  });

  const employee = await prisma.user.upsert({
    where: { email: 'employee@mis.local' },
    update: {},
    create: {
      employeeCode: 'EMP-0005',
      fullName: 'Youvee Employee',
      email: 'employee@mis.local',
      passwordHash,
      roles: [Role.EMPLOYEE],
      departmentId: engineering.id,
      l1ApproverId: l1Approver.id,
      l2ApproverId: l2Approver.id,
    },
  });

  const employee2 = await prisma.user.upsert({
    where: { email: 'employee2@mis.local' },
    update: {},
    create: {
      employeeCode: 'EMP-0006',
      fullName: 'Sana Sales',
      email: 'employee2@mis.local',
      passwordHash,
      roles: [Role.EMPLOYEE],
      departmentId: sales.id,
      l1ApproverId: l1Approver.id,
      l2ApproverId: l2Approver.id,
    },
  });

  const categoryDefs: Array<{ name: string; description: string; policyLimit: number }> = [
    { name: 'Travel', description: 'Flights, trains, cabs', policyLimit: 15000 },
    { name: 'Lodging', description: 'Hotel stays', policyLimit: 8000 },
    { name: 'Meals', description: 'Client & travel meals', policyLimit: 2000 },
    { name: 'Office Supplies', description: 'Stationery, small equipment', policyLimit: 5000 },
    { name: 'Client Entertainment', description: 'Client hospitality', policyLimit: 10000 },
    { name: 'Communication', description: 'Phone/internet reimbursement', policyLimit: 1500 },
  ];
  for (const c of categoryDefs) {
    await prisma.expenseCategory.upsert({ where: { name: c.name }, update: {}, create: c });
  }

  await prisma.slaConfig.upsert({
    where: { level: ApprovalLevel.L1 },
    update: {},
    create: { level: ApprovalLevel.L1, daysToAct: 3, escalationDays: 5, escalateToUserId: l2Approver.id },
  });
  await prisma.slaConfig.upsert({
    where: { level: ApprovalLevel.L2 },
    update: {},
    create: { level: ApprovalLevel.L2, daysToAct: 3, escalationDays: 5, escalateToUserId: admin.id },
  });

  const laptop = await prisma.asset.upsert({
    where: { assetTag: 'AST-LAP-0001' },
    update: {},
    create: {
      assetTag: 'AST-LAP-0001',
      category: 'Laptop',
      makeModel: 'Dell Latitude 5440',
      serialNumber: 'SN-DL5440-0001',
      purchaseDate: new Date('2025-01-15'),
      purchaseCost: 78000,
      warrantyExpiry: new Date('2028-01-15'),
      condition: 'New',
      status: AssetStatus.IN_STOCK,
    },
  });

  await prisma.asset.upsert({
    where: { assetTag: 'AST-MOB-0002' },
    update: {},
    create: {
      assetTag: 'AST-MOB-0002',
      category: 'Mobile',
      makeModel: 'iPhone 14',
      serialNumber: 'SN-IP14-0002',
      purchaseDate: new Date('2025-03-01'),
      purchaseCost: 65000,
      warrantyExpiry: new Date('2026-09-15'),
      condition: 'New',
      status: AssetStatus.IN_STOCK,
    },
  });

  const existingAssignment = await prisma.assetAssignment.findFirst({
    where: { assetId: laptop.id, isActive: true },
  });
  if (!existingAssignment) {
    await prisma.assetAssignment.create({
      data: { assetId: laptop.id, employeeId: employee.id, issueCondition: 'New', isActive: true },
    });
    await prisma.asset.update({ where: { id: laptop.id }, data: { status: AssetStatus.ISSUED } });
    await prisma.assetEvent.create({
      data: {
        assetId: laptop.id,
        eventType: AssetEventType.ISSUED,
        actorId: admin.id,
        details: `Issued to employee ${employee.fullName} (seed data)`,
      },
    });
  }

  console.log('Seed complete.');
  console.log('----------------------------------------------------');
  console.log('Demo login credentials (password for all: Password@123)');
  console.log(`Admin:        ${admin.email}`);
  console.log(`Finance:      ${financeUser.email}`);
  console.log(`L2 Approver:  ${l2Approver.email}`);
  console.log(`L1 Approver:  ${l1Approver.email}`);
  console.log(`Employee:     ${employee.email}`);
  console.log(`Employee 2:   ${employee2.email}`);
  console.log('----------------------------------------------------');
}

main()
  .catch((e: unknown) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => {
    void prisma.$disconnect();
  });
