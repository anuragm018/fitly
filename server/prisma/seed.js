// prisma/seed.js
import bcrypt from 'bcrypt';
import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';

dotenv.config();

const prisma = new PrismaClient();

async function main() {
  const email = 'admin@fitly.app';
  const password = 'Admin@12345'; // ← change after first login

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    console.log('ℹ️  Admin already exists:', email);
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const admin = await prisma.user.create({
    data: {
      name: 'Fitly Admin',
      email,
      passwordHash,
      role: 'ADMIN',
      plan: 'PRO',
    },
  });

  console.log('✅ Admin created:');
  console.log('   Email:', admin.email);
  console.log('   Password:', password);
  console.log('   ⚠️  Change password after first login!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());