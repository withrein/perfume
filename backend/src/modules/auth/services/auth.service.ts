import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  Inject,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { eq } from 'drizzle-orm';
import { NeonHttpDatabase } from 'drizzle-orm/neon-http';
import { DRIZZLE } from '@/database/database.module';
import * as schema from '@/database/schema';
import { LoginDto } from '../dto/login.dto';
import { RegisterDto } from '../dto/register.dto';
import { ForgotPasswordDto } from '../dto/forgot-password.dto';
import { ResetPasswordDto } from '../dto/reset-password.dto';
import { VerifyEmailDto } from '../dto/verify-email.dto';
import { RefreshTokenDto } from '../dto/refresh-token.dto';
import { EmailAlreadyVerifiedException } from '../exceptions/email-already-verified.exception';
import { InvalidVerificationTokenException } from '../exceptions/invalid-verification-token.exception';
import { InvalidTokenException } from '../exceptions/invalid-token.exception';
import { ExpiredTokenException } from '../exceptions/expired-token.exception';

interface TokenPayload {
  sub: number;
  email: string;
  role: string;
  type: 'access' | 'refresh' | 'password-reset' | 'email-verification';
}

@Injectable()
export class AuthService {
  constructor(
    @Inject(DRIZZLE) private db: NeonHttpDatabase<typeof schema>,
    private jwtService: JwtService,
    private configService: ConfigService,
  ) {}

  async register(registerDto: RegisterDto) {
    const existingUser = await this.db.query.users.findFirst({
      where: eq(schema.users.email, registerDto.email),
    });

    if (existingUser) {
      throw new ConflictException('Email already exists');
    }

    const hashedPassword = await bcrypt.hash(
      registerDto.password,
      parseInt(this.configService.get('BCRYPT_ROUNDS') || '10'),
    );

    const [newUser] = await this.db
      .insert(schema.users)
      .values({
        email: registerDto.email,
        password: hashedPassword,
        firstName: registerDto.firstName,
        lastName: registerDto.lastName,
        phone: registerDto.phone,
      })
      .returning();

    const { accessToken, refreshToken } = await this.generateTokens(
      newUser.id,
      newUser.email,
      newUser.role,
    );

    return {
      user: this.sanitizeUser(newUser),
      accessToken,
      refreshToken,
    };
  }

  async login(loginDto: LoginDto) {
    const user = await this.db.query.users.findFirst({
      where: eq(schema.users.email, loginDto.email),
    });

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isPasswordValid = await bcrypt.compare(
      loginDto.password,
      user.password,
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const { accessToken, refreshToken } = await this.generateTokens(
      user.id,
      user.email,
      user.role,
    );

    return {
      user: this.sanitizeUser(user),
      accessToken,
      refreshToken,
    };
  }

  async refreshAccessToken(refreshTokenDto: RefreshTokenDto) {
    try {
      const payload = await this.jwtService.verifyAsync<TokenPayload>(
        refreshTokenDto.refreshToken,
        {
          secret: this.configService.get('JWT_REFRESH_SECRET') || this.configService.get('JWT_SECRET'),
        },
      );

      if (payload.type !== 'refresh') {
        throw new InvalidTokenException('Invalid token type');
      }

      const user = await this.db.query.users.findFirst({
        where: eq(schema.users.id, payload.sub),
      });

      if (!user) {
        throw new UnauthorizedException('User not found');
      }

      const accessToken = await this.jwtService.signAsync(
        {
          sub: user.id,
          email: user.email,
          role: user.role,
          type: 'access',
        },
        {
          secret: this.configService.get('JWT_SECRET') || 'your-secret-key',
          expiresIn: this.configService.get('JWT_EXPIRES_IN') || '7d',
        },
      );

      return {
        accessToken,
        user: this.sanitizeUser(user),
      };
    } catch (error: any) {
      if (error.name === 'TokenExpiredError') {
        throw new ExpiredTokenException('Refresh token has expired');
      }
      throw new InvalidTokenException('Invalid refresh token');
    }
  }

  async validateUser(userId: number) {
    const user = await this.db.query.users.findFirst({
      where: eq(schema.users.id, userId),
    });

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    return this.sanitizeUser(user);
  }

  async forgotPassword(forgotPasswordDto: ForgotPasswordDto) {
    const user = await this.db.query.users.findFirst({
      where: eq(schema.users.email, forgotPasswordDto.email),
    });

    if (!user) {
      // Return success anyway to prevent email enumeration
      return {
        message: 'If the email exists, a password reset link has been sent',
      };
    }

    // Generate reset token (valid for 1 hour)
    const resetToken = this.jwtService.sign(
      {
        sub: user.id,
        email: user.email,
        type: 'password-reset' as const,
      },
      {
        secret: this.configService.get('JWT_SECRET') || 'your-secret-key',
        expiresIn: '1h',
      },
    );

    // In production, you would send an email with the reset link
    // For now, we'll log it to the console
    console.log('Password reset token:', resetToken);
    console.log('Reset link:', `${this.configService.get('FRONTEND_URL')}/reset-password?token=${resetToken}`);

    return {
      message: 'If the email exists, a password reset link has been sent',
    };
  }

  async resetPassword(resetPasswordDto: ResetPasswordDto) {
    try {
      const payload = await this.jwtService.verifyAsync<TokenPayload>(
        resetPasswordDto.token,
        {
          secret: this.configService.get('JWT_SECRET') || 'your-secret-key',
        },
      );

      if (payload.type !== 'password-reset') {
        throw new InvalidTokenException('Invalid token type');
      }

      const user = await this.db.query.users.findFirst({
        where: eq(schema.users.id, payload.sub),
      });

      if (!user) {
        throw new UnauthorizedException('User not found');
      }

      const hashedPassword = await bcrypt.hash(
        resetPasswordDto.newPassword,
        parseInt(this.configService.get('BCRYPT_ROUNDS') || '10'),
      );

      await this.db
        .update(schema.users)
        .set({ password: hashedPassword })
        .where(eq(schema.users.id, user.id));

      return {
        message: 'Password has been reset successfully',
      };
    } catch (error: any) {
      if (error.name === 'TokenExpiredError') {
        throw new ExpiredTokenException('Reset token has expired');
      }
      throw new InvalidTokenException('Invalid reset token');
    }
  }

  async sendVerificationEmail(sendVerificationDto: { email: string }) {
    const user = await this.db.query.users.findFirst({
      where: eq(schema.users.email, sendVerificationDto.email),
    });

    if (!user) {
      return {
        message: 'If the email exists, a verification link has been sent',
      };
    }

    if (user.isEmailVerified) {
      throw new ConflictException('Email is already verified');
    }

    // Generate verification token (valid for 24 hours)
    const verificationToken = this.jwtService.sign(
      {
        sub: user.id,
        email: user.email,
        type: 'email-verification' as const,
      },
      {
        secret: this.configService.get('JWT_SECRET') || 'your-secret-key',
        expiresIn: '24h',
      },
    );

    // In production, you would send an email with the verification link
    // For now, we'll log it to the console
    console.log('Email verification token:', verificationToken);
    console.log('Verification link:', `${this.configService.get('FRONTEND_URL')}/verify-email?token=${verificationToken}`);

    return {
      message: 'If the email exists, a verification link has been sent',
    };
  }

  async verifyEmail(verifyEmailDto: VerifyEmailDto) {
    try {
      const payload = await this.jwtService.verifyAsync<TokenPayload>(
        verifyEmailDto.token,
        {
          secret: this.configService.get('JWT_SECRET') || 'your-secret-key',
        },
      );

      if (payload.type !== 'email-verification') {
        throw new InvalidTokenException('Invalid token type');
      }

      if (payload.email !== verifyEmailDto.email) {
        throw new InvalidVerificationTokenException('Email does not match token');
      }

      const user = await this.db.query.users.findFirst({
        where: eq(schema.users.id, payload.sub),
      });

      if (!user) {
        throw new UnauthorizedException('User not found');
      }

      if (user.isEmailVerified) {
        throw new EmailAlreadyVerifiedException();
      }

      await this.db
        .update(schema.users)
        .set({ isEmailVerified: true })
        .where(eq(schema.users.id, user.id));

      return {
        message: 'Email verified successfully',
        user: this.sanitizeUser(user),
      };
    } catch (error: any) {
      if (error instanceof EmailAlreadyVerifiedException) {
        throw error;
      }
      if (error.name === 'TokenExpiredError') {
        throw new ExpiredTokenException('Verification token has expired');
      }
      throw new InvalidVerificationTokenException('Invalid verification token');
    }
  }

  private async generateTokens(
    userId: number,
    email: string,
    role: string,
  ): Promise<{ accessToken: string; refreshToken: string }> {
    const payload = { sub: userId, email, role };

    const accessToken = await this.jwtService.signAsync(
      {
        ...payload,
        type: 'access' as const,
      },
      {
        secret: this.configService.get('JWT_SECRET') || 'your-secret-key',
        expiresIn: this.configService.get('JWT_EXPIRES_IN') || '7d',
      },
    );

    const refreshToken = await this.jwtService.signAsync(
      {
        ...payload,
        type: 'refresh' as const,
      },
      {
        secret: this.configService.get('JWT_REFRESH_SECRET') || this.configService.get('JWT_SECRET'),
        expiresIn: this.configService.get('JWT_REFRESH_EXPIRES_IN') || '30d',
      },
    );

    return { accessToken, refreshToken };
  }

  private sanitizeUser(user: any) {
    const { password, ...sanitizedUser } = user;
    return sanitizedUser;
  }
}
