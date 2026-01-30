import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpStatus,
} from '@nestjs/common';
import { PrismaClientKnownRequestError } from '@prisma/client/runtime/library';

@Catch(PrismaClientKnownRequestError)
export class PrismaExceptionFilter implements ExceptionFilter {
  catch(
    exception: PrismaClientKnownRequestError,
    host: ArgumentsHost,
  ) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse();

    switch (exception.code) {
      case 'P2002':
        return response.status(HttpStatus.CONFLICT).json({
          message: 'Unique constraint failed',
        });

      case 'P2025':
        return response.status(HttpStatus.NOT_FOUND).json({
          message: 'Record not found',
        });

      default:
        return response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
          message: 'Database error',
        });
    }
  }
}
