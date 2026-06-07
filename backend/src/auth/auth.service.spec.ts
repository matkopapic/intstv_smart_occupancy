import { UnauthorizedException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import { UserRole } from '../users/user-role.enum';
import { UsersService } from '../users/users.service';
import { AuthService } from './auth.service';
import { JwtService } from '@nestjs/jwt';

describe('AuthService', () => {
  let authService: AuthService;
  let usersService: jest.Mocked<Pick<UsersService, 'findById' | 'findByUsername'>>;
  let jwtService: jest.Mocked<Pick<JwtService, 'signAsync'>>;

  beforeEach(async () => {
    usersService = {
      findById: jest.fn(),
      findByUsername: jest.fn(),
    };

    jwtService = {
      signAsync: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: UsersService,
          useValue: usersService,
        },
        {
          provide: JwtService,
          useValue: jwtService,
        },
      ],
    }).compile();

    authService = module.get(AuthService);
  });

  it('logs in with valid credentials', async () => {
    const passwordHash = await bcrypt.hash('password123', 10);
    usersService.findByUsername.mockResolvedValue({
      id: 1,
      username: 'admin',
      passwordHash,
      role: UserRole.ADMIN,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    jwtService.signAsync.mockResolvedValue('token');

    await expect(authService.login('admin', 'password123')).resolves.toEqual({
      accessToken: 'token',
      user: {
        id: 1,
        username: 'admin',
        role: UserRole.ADMIN,
      },
    });
  });

  it('rejects unknown users', async () => {
    usersService.findByUsername.mockResolvedValue(null);

    await expect(authService.login('admin', 'password123')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('rejects invalid passwords', async () => {
    const passwordHash = await bcrypt.hash('password123', 10);
    usersService.findByUsername.mockResolvedValue({
      id: 1,
      username: 'admin',
      passwordHash,
      role: UserRole.ADMIN,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    await expect(authService.login('admin', 'wrong-password')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });
});
