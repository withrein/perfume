import { HttpException, HttpStatus } from '@nestjs/common';

export class EmailAlreadyVerifiedException extends HttpException {
  constructor(message: string = 'Email is already verified') {
    super(message, HttpStatus.BAD_REQUEST);
  }
}
