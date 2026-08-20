import { UserType, AdminRole, ClientUserRole } from '@prisma/client';

export interface JwtPayload {
  sub: string;
  email: string;
  userType: UserType;
  role?: AdminRole | ClientUserRole;
  clientId?: string;
}
