import bcrypt from 'bcryptjs';
import jwt, { type JwtPayload, type SignOptions } from 'jsonwebtoken';
import { env } from '../config/env.js';
import type { UserRecord } from '../domain/models.js';
import type { UserRepository } from '../repositories/contracts.js';
import { AppError, notFound } from '../shared/app-error.js';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: 'USER' | 'ADMIN';
}

const safeUser = ({ id, name, email, role }: UserRecord): AuthUser => ({ id, name, email, role });

export class AuthService {
  constructor(private readonly users: UserRepository) {}

  async register(input: { name: string; email: string; password: string }) {
    const email = input.email.trim().toLowerCase();
    if (await this.users.findByEmail(email)) throw new AppError(409, 'EMAIL_IN_USE', 'An account with this email already exists.');
    const passwordHash = await bcrypt.hash(input.password, 12);
    const user = await this.users.create({ name: input.name.trim(), email, passwordHash });
    return { user: safeUser(user), token: this.createToken(user) };
  }

  async login(input: { email: string; password: string }) {
    const user = await this.users.findByEmail(input.email.trim().toLowerCase());
    if (!user || !(await bcrypt.compare(input.password, user.passwordHash))) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.');
    }
    return { user: safeUser(user), token: this.createToken(user) };
  }

  async me(id: string) {
    const user = await this.users.findById(id);
    if (!user) throw notFound('User');
    return safeUser(user);
  }

  verify(token: string) {
    try {
      const payload = jwt.verify(token, env.JWT_SECRET, { issuer: 'wati-copilot', audience: 'wati-copilot-web' }) as JwtPayload & { email: string; role: 'USER' | 'ADMIN' };
      if (!payload.sub || !payload.email || !payload.role) throw new Error('Missing token claims');
      return { id: payload.sub, email: payload.email, role: payload.role };
    } catch {
      throw new AppError(401, 'INVALID_TOKEN', 'Authentication token is invalid or expired.');
    }
  }

  private createToken(user: UserRecord) {
    const options: SignOptions = {
      subject: user.id,
      expiresIn: env.JWT_EXPIRES_IN as NonNullable<SignOptions['expiresIn']>,
      issuer: 'wati-copilot',
      audience: 'wati-copilot-web',
    };
    return jwt.sign(
      { email: user.email, role: user.role },
      env.JWT_SECRET,
      options,
    );
  }
}
