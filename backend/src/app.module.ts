import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ServeStaticModule } from '@nestjs/serve-static';
import { TypeOrmModule, type TypeOrmModuleOptions } from '@nestjs/typeorm';
import { dirname, resolve } from 'node:path';
import { mkdirSync } from 'node:fs';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { ReservationsModule } from './reservations/reservations.module';
import { RoomsModule } from './rooms/rooms.module';
import { User } from './users/user.entity';
import { UsersModule } from './users/users.module';

function resolveDatabasePath(databasePath: string): string {
  if (databasePath === ':memory:') {
    return databasePath;
  }

  const absolutePath = resolve(process.cwd(), databasePath);
  mkdirSync(dirname(absolutePath), { recursive: true });
  return absolutePath;
}

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    ServeStaticModule.forRoot({
      rootPath: resolve(process.cwd(), '../frontend/dist'),
      exclude: ['/auth*', '/rooms*', '/reservations*'],
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService): TypeOrmModuleOptions => ({
        type: 'better-sqlite3',
        database: resolveDatabasePath(configService.getOrThrow<string>('DB_PATH')),
        entities: [User],
        autoLoadEntities: true,
        synchronize: configService.get<string>('NODE_ENV') !== 'production',
      }),
    }),
    UsersModule,
    AuthModule,
    RoomsModule,
    ReservationsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
