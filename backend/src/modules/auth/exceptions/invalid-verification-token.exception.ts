import { HttpException, HttpStatus } from '@nestjs/common';

export class InvalidVerificationTokenException extends HttpException {
  constructor(message: string = 'Invalid verification token') {
    super(message, HttpStatus.BAD_REQUEST);
  }
}
