import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { ServeStaticModule } from '@nestjs/serve-static';
import { ThrottlerModule } from '@nestjs/throttler';
import { join } from 'path';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { ImagesModule } from './images/images.module';
import { FoldersModule } from './folders/folders.module';
import { ApiKeysModule } from './api-keys/api-keys.module';
import { SharesModule } from './shares/shares.module';
import { TagsModule } from './tags/tags.module';
import { AdminModule } from './admin/admin.module';
import { PrismaModule } from './prisma/prisma.module';
import { MailModule } from './mail/mail.module';
import { CsrfGuard } from './common/guards/csrf.guard';
import { SpaFallbackController } from './spa-fallback.controller';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    // Rate limiting: 100 requests per minute
    ThrottlerModule.forRoot([{
      ttl: 60000,
      limit: 100,
    }]),
    ServeStaticModule.forRoot({
      rootPath: join(__dirname, '..', 'web', 'dist'),
      exclude: ['/auth/{*path}', '/users/{*path}', '/images/{*path}', '/folders/{*path}', '/api-keys/{*path}', '/shares/{*path}', '/tags/{*path}', '/admin/{*path}', '/i/{*path}', '/s/{*path}'],
    }),
    PrismaModule,
    MailModule,
    AuthModule,
    UsersModule,
    ImagesModule,
    FoldersModule,
    ApiKeysModule,
    SharesModule,
    TagsModule,
    AdminModule,
  ],
  controllers: [SpaFallbackController],
  providers: [
    {
      provide: APP_GUARD,
      useClass: CsrfGuard,
    },
  ],
})
export class AppModule {}
