import { registerDecorator, ValidationOptions } from 'class-validator';

export function IsPositiveInteger(options?: ValidationOptions): PropertyDecorator {
  return (target, propertyName) => {
    registerDecorator({
      name: 'isPositiveInteger',
      target: target.constructor,
      propertyName: propertyName.toString(),
      options: {
        message: '$property must be a positive whole number.',
        ...options,
      },
      validator: {
        validate(value: unknown): boolean {
          return typeof value === 'number' && Number.isInteger(value) && value > 0;
        },
      },
    });
  };
}
