export interface Restaurant {
  readonly id: number;
  name: string;
  area: string;
  isOpen: boolean;
  imageKey?: string;
  imageThumbnailKey?: string;
}
