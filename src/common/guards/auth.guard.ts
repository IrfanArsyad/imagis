import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private jwtService: JwtService,
    private configService: ConfigService,
    private prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();

    // 1. Check API key header
    const apiKey = request.headers['x-api-key'];
    if (apiKey) {
      return this.validateApiKey(apiKey, request);
    }

    // 2. Check Bearer token in Authorization header
    const authHeader = request.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      return this.validateJwt(token, request);
    }

    // 3. Check HTTP-only cookie
    const cookieToken = request.cookies?.token;
    if (cookieToken) {
      return this.validateJwt(cookieToken, request);
    }

    throw new UnauthorizedException(
      'Authentication required. Provide Bearer token, X-API-Key header, or login.',
    );
  }

  private async validateApiKey(
    apiKey: string,
    request: any,
  ): Promise<boolean> {
    const key = await this.prisma.apiKey.findUnique({
      where: { key: apiKey },
      include: { user: true },
    });

    if (!key) {
      throw new UnauthorizedException('Invalid API key');
    }

    await this.prisma.apiKey.update({
      where: { id: key.id },
      data: { lastUsed: new Date() },
    });

    request.user = {
      id: key.user.id,
      email: key.user.email,
      name: key.user.name,
    };

    return true;
  }

  private async validateJwt(token: string, request: any): Promise<boolean> {
    try {
      const payload = this.jwtService.verify(token, {
        secret: this.configService.get<string>('JWT_SECRET'),
      });

      const user = await this.prisma.user.findUnique({
        where: { id: payload.sub },
      });

      if (!user) {
        throw new UnauthorizedException('User not found');
      }

      request.user = {
        id: user.id,
        email: user.email,
        name: user.name,
      };

      return true;
    } catch {
      throw new UnauthorizedException('Invalid token');
    }
  }
}
