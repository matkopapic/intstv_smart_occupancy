import { UserRole } from '../users/user-role.enum';

export type JwtUser = {
  sub: number;
  username: string;
  role: UserRole;
};

export type AuthResponse = {
  accessToken: string;
  user: {
    id: number;
    username: string;
    role: UserRole;
  };
};
