import { SetMetadata } from '@nestjs/common';
import { UserType, AdminRole, ClientUserRole } from '@prisma/client';

export const ROLES_KEY = 'roles';
export type AllowedRole = UserType | AdminRole | ClientUserRole;

export const Roles = (...roles: AllowedRole[]) => SetMetadata(ROLES_KEY, roles);
