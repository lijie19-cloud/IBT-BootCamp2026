import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';

export type Area = 'Bole';
const AREAS: readonly Area[] = ['Bole'];

@Injectable()
export class ParseAreaPipe implements PipeTransform<string, Area> {
  transform(value: string): Area {
    const normalised = value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
    if (!AREAS.includes(normalised as Area)) {
      throw new BadRequestException(`area must be one of: ${AREAS.join(', ')}`);
    }
    return normalised as Area;
  }
}
