import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export type CurrentUserData = {
  id: string;
  email: string;
  name: string | null;
};

export const CurrentUser = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): CurrentUserData => {
    const request = ctx.switchToHttp().getRequest();
    return request.user;
  },
);
