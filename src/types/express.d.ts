import type { UserRole } from '../db/schema';

declare global {
  namespace Express {
    export interface Request {
      user?: {
        id: string;
        email: string;
        role: UserRole;
      };
    }
  }
}
