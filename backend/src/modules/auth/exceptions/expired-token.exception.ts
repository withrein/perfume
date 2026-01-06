import { HttpException, HttpStatus } from '@nestjs/common';

export class ExpiredTokenException extends HttpException {
  constructor(message: string = 'Token has expired') {
    super(message, HttpStatus.UNAUTHORIZED);
  }
}
