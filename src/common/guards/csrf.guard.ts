import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';

// Routes that don't require CSRF protection (no session yet)
const CSRF_EXEMPT_ROUTES = [
  '/auth/login',
  '/auth/logout',
  '/auth/forgot-password',
  '/auth/reset-password',
  '/s/', // Public share links
];

@Injectable()
export class CsrfGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const method = request.method;
    const path = request.path;

    // Skip CSRF check for safe methods
    if (['GET', 'HEAD', 'OPTIONS'].includes(method)) {
      return true;
    }

    // Skip CSRF check for exempt routes
    if (CSRF_EXEMPT_ROUTES.some((route) => path.startsWith(route))) {
      return true;
    }

    // Skip CSRF check if using API key (external integrations)
    if (request.headers['x-api-key']) {
      return true;
    }

    // For cookie-based auth, validate CSRF token
    const csrfCookie = request.cookies?.['csrf-token'];
    const csrfHeader = request.headers['x-csrf-token'];

    if (!csrfCookie || !csrfHeader) {
      throw new ForbiddenException('CSRF token missing');
    }

    if (csrfCookie !== csrfHeader) {
      throw new ForbiddenException('CSRF token mismatch');
    }

    return true;
  }
}
