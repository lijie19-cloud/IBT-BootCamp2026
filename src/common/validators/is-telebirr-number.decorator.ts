import { registerDecorator, ValidationOptions } from 'class-validator';

const TELEBIRR_NUMBER = /^(?:\+251|0)9\d{8}$/;

export function IsTeleBirrNumber(options?: ValidationOptions): PropertyDecorator {
  return (target, propertyName) => {
    registerDecorator({
      name: 'isTeleBirrNumber',
      target: target.constructor,
      propertyName: propertyName.toString(),
      options: {
        message: 'Enter a TeleBirr number as 09xxxxxxxx or +2519xxxxxxxx.',
        ...options,
      },
      validator: {
        validate(value: unknown): boolean {
          return typeof value === 'string' && TELEBIRR_NUMBER.test(value);
        },
      },
    });
  };
}
