import type { Session, SessionData } from 'express-session';

import type { User } from '../../generated/prisma/client.js';

declare module 'http' {
  interface IncomingMessage {
    user?: User;
    query?: Record<string, string>;
    session: Session & Partial<SessionData>;
    isAuthenticated(): boolean;
    login(user: User, done: (error?: unknown) => void): void;
    logout(done: (error?: unknown) => void): void;
  }
}
