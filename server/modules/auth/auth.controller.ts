import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthGuard, OptionalAuthGuard, AdminGuard, type AuthRequest } from './auth.guard';
import {
  ChangeOwnPasswordDto,
  CreateUserDto,
  LoginDto,
  RegisterDto,
  UpdateUserDto,
} from './dto';
import type {
  AuthResponse,
  NavUser,
} from '@shared/api.interface';

@Controller('api/auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  async register(@Body() dto: RegisterDto): Promise<AuthResponse> {
    return this.authService.register(
      dto.username,
      dto.password,
      dto.displayName,
    );
  }

  @Post('login')
  async login(@Body() dto: LoginDto): Promise<AuthResponse> {
    return this.authService.login(dto.username, dto.password);
  }

  @UseGuards(OptionalAuthGuard)
  @Get('me')
  async getMe(@Req() req: AuthRequest): Promise<{ user: NavUser | null }> {
    if (!req.user) {
      return { user: null };
    }
    const user = await this.authService.findById(req.user.userId);
    return { user };
  }

  /** 滑动续期：带有效登录态调用，换发一张新的长期令牌 */
  @UseGuards(AuthGuard)
  @Post('refresh')
  async refresh(@Req() req: AuthRequest): Promise<{ token: string }> {
    return { token: await this.authService.refreshToken(req.user) };
  }

  /** 普通用户自助修改自己的密码（需登录 + 校验当前密码） */
  @UseGuards(AuthGuard)
  @Patch('password')
  async changeOwnPassword(
    @Req() req: AuthRequest,
    @Body() dto: ChangeOwnPasswordDto,
  ): Promise<{ success: true }> {
    await this.authService.changeOwnPassword(
      req.user.userId,
      dto.currentPassword,
      dto.newPassword,
    );
    return { success: true };
  }

  @UseGuards(AuthGuard, AdminGuard)
  @Post('users')
  async createUser(@Body() dto: CreateUserDto): Promise<{ user: NavUser }> {
    const user = await this.authService.adminCreateUser(
      dto.username,
      dto.password,
      dto.displayName,
      dto.role,
    );
    return { user };
  }

  @UseGuards(AuthGuard, AdminGuard)
  @Get('users')
  async getUsers(): Promise<{ users: NavUser[] }> {
    const users = await this.authService.findAll();
    return { users };
  }

  @UseGuards(AuthGuard, AdminGuard)
  @Patch('users/:id')
  async updateUser(
    @Param('id') id: string,
    @Body() dto: UpdateUserDto,
  ): Promise<{ user: NavUser }> {
    const user = await this.authService.updateUser(id, {
      displayName: dto.displayName,
      role: dto.role,
      isActive: dto.isActive,
      password: dto.password,
    });
    return { user };
  }

  @UseGuards(AuthGuard, AdminGuard)
  @Delete('users/:id')
  async deleteUser(@Param('id') id: string): Promise<{ success: true }> {
    await this.authService.deleteUser(id);
    return { success: true };
  }
}
