import {
  Controller,
  Post,
  Body,
  UseGuards,
} from '@nestjs/common';

import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

import { JwtAuthGuard } from './dto/jwt.guard';
import { CurrentUser } from './current-user.decorator';

import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  /* -------------------------------------------------------------------------- */
  /*                                   REGISTER                                 */
  /* -------------------------------------------------------------------------- */
  @ApiBearerAuth('access-token')
  @UseGuards(JwtAuthGuard)
  @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.auth.register(dto.email, dto.password, dto.name);
  }

  /* -------------------------------------------------------------------------- */
  /*                                    LOGIN                                   */
  /* -------------------------------------------------------------------------- */
  @ApiBearerAuth('access-token')
  @UseGuards(JwtAuthGuard)
  @Throttle({ default: { limit: 5, ttl: 60 } })
  @Post('login')
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto.email, dto.password);
  }

  /* -------------------------------------------------------------------------- */
  /*                               REFRESH TOKEN                                */
  /* -------------------------------------------------------------------------- */
  @ApiBearerAuth('access-token')
  @UseGuards(JwtAuthGuard)
  @Post('refresh')
  refresh(@Body('refreshToken') refreshToken: string) {
    return this.auth.refresh(refreshToken);
  }

  /* -------------------------------------------------------------------------- */
  /*                                    LOGOUT                                  */
  /* -------------------------------------------------------------------------- */
  @ApiBearerAuth('access-token')
  @UseGuards(JwtAuthGuard)
  @UseGuards(JwtAuthGuard)
  @Post('logout')
  logout(@CurrentUser() user: { userId: number }) {
    return this.auth.logout(user.userId);
  }
}
