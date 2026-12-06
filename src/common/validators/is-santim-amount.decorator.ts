import { registerDecorator, ValidationOptions } from 'class-validator';

export const MAX_SANTIM_AMOUNT = 10_000_000;

export function IsSantimAmount(options?: ValidationOptions): PropertyDecorator {
  return (target, propertyName) => {
    registerDecorator({
      name: 'isSantimAmount',
      target: target.constructor,
      propertyName: propertyName.toString(),
      options: {
        message: '$property must be a whole amount from 1 to 10,000,000 santim.',
        ...options,
      },
      validator: {
        validate(value: unknown): boolean {
          return Number.isInteger(value) && (value as number) >= 1 && (value as number) <= MAX_SANTIM_AMOUNT;
        },
      },
    });
  };
}
