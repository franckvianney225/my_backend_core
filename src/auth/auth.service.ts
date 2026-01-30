import {
  Injectable,
  UnauthorizedException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { randomBytes } from 'crypto';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
  ) {}

  /* -------------------------------------------------------------------------- */
  /*                               HELPERS TOKENS                               */
  /* -------------------------------------------------------------------------- */

  private generateRefreshToken(): string {
    return randomBytes(64).toString('hex');
  }

  private hashToken(token: string): Promise<string> {
    return bcrypt.hash(token, 10);
  }

  private async issueTokens(userId: number, email: string, role: string,) {
    const accessToken = this.jwt.sign(
      { sub: userId, email, role },
      { expiresIn: '15m' },
    );

    const refreshToken = this.generateRefreshToken();
    const hashedRefreshToken = await this.hashToken(refreshToken);

    await this.prisma.refreshToken.create({
      data: {
        token: hashedRefreshToken,
        userId,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 jours
      },
    });

    return {
      accessToken,
      refreshToken,
    };
  }

  /* -------------------------------------------------------------------------- */
  /*                                   REGISTER                                 */
  /* -------------------------------------------------------------------------- */

  async register(email: string, password: string, name: string) {
    const exists = await this.prisma.user.findUnique({
      where: { email },
    });

    if (exists) {
      throw new ConflictException('Email already exists');
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await this.prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        name,
      },
    });

    return this.issueTokens(user.id, user.email, user.role);
  }

  /* -------------------------------------------------------------------------- */
  /*                                    LOGIN                                   */
  /* -------------------------------------------------------------------------- */

  async login(email: string, password: string) {
    const user = await this.prisma.user.findUnique({
      where: { email },
    });

    if (!user || !user.password) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const passwordMatch = await bcrypt.compare(password, user.password);

    if (!passwordMatch) {
      throw new UnauthorizedException('Invalid credentials');
    }

    return this.issueTokens(user.id, user.email, user.role);
  }

  /* -------------------------------------------------------------------------- */
  /*                                 REFRESH TOKEN                              */
  /* -------------------------------------------------------------------------- */

  async refresh(refreshToken: string) {
    const storedTokens = await this.prisma.refreshToken.findMany({
      where: {
        expiresAt: { gt: new Date() },
      },
      include: { user: true },
    });

    for (const stored of storedTokens) {
      const match = await bcrypt.compare(refreshToken, stored.token);

      if (match) {
        // Rotation : on supprime l'ancien refresh token
        await this.prisma.refreshToken.delete({
          where: { id: stored.id },
        });

        return this.issueTokens(stored.userId, stored.user.email , stored.user.role);
      }
    }

    throw new UnauthorizedException('Invalid refresh token');
  }

  /* -------------------------------------------------------------------------- */
  /*                                    LOGOUT                                  */
  /* -------------------------------------------------------------------------- */

  async logout(userId: number) {
    await this.prisma.refreshToken.deleteMany({
      where: { userId },
    });

    return { message: 'Logged out successfully' };
  }
}
