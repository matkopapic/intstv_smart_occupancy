import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { AppModule } from '../app.module';
import { UserRole } from '../users/user-role.enum';
import { UsersService } from '../users/users.service';

type SeedUser = {
  username: string;
  password: string;
  role: UserRole;
};

async function seedUser(usersService: UsersService, user: SeedUser, logger: Logger) {
  const existingUser = await usersService.findByUsername(user.username);

  if (existingUser) {
    logger.log(`Skipping existing user: ${user.username}`);
    return;
  }

  const passwordHash = await bcrypt.hash(user.password, 10);
  await usersService.create({
    username: user.username,
    passwordHash,
    role: user.role,
  });

  logger.log(`Seeded ${user.role} user: ${user.username}`);
}

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AppModule);
  const logger = new Logger('SeedUsers');

  try {
    const configService = app.get(ConfigService);
    const usersService = app.get(UsersService);
    const adminPassword = configService.get<string>('SEED_ADMIN_PASSWORD');
    const userPassword = configService.get<string>('SEED_USER_PASSWORD');
    const user2Password = configService.get<string>('SEED_USER2_PASSWORD');

    if (!adminPassword || !userPassword || !user2Password) {
      throw new Error(
        'SEED_ADMIN_PASSWORD, SEED_USER_PASSWORD, and SEED_USER2_PASSWORD must be set before seeding users.',
      );
    }

    const seedUsers: SeedUser[] = [
      {
        username: configService.getOrThrow<string>('SEED_ADMIN_USERNAME'),
        password: adminPassword,
        role: UserRole.ADMIN,
      },
      {
        username: configService.getOrThrow<string>('SEED_USER_USERNAME'),
        password: userPassword,
        role: UserRole.USER,
      },
      {
        username: configService.getOrThrow<string>('SEED_USER2_USERNAME'),
        password: user2Password,
        role: UserRole.USER,
      },
    ];

    for (const seedUserConfig of seedUsers) {
      await seedUser(usersService, seedUserConfig, logger);
    }
  } finally {
    await app.close();
  }
}

void bootstrap();
