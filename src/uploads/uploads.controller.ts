import {
  Controller,
  Post,
  Param,
  ParseIntPipe,
  UploadedFile,
  UseGuards,
  UseInterceptors,
  SetMetadata,
  ParseFilePipe,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBody, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from '../common/decorators/roles.decorator.js';
import {
  ImageUploadPolicyGuard,
  IMAGE_UPLOAD_RESOURCE,
} from './image-upload-policy.guard.js';
import {
  ImageSizeValidator,
  ImageSignatureValidator,
  MAX_IMAGE_BYTES,
} from './image-file.validators.js';
import { ImageUploadService } from './image-upload.service.js';

type UploadedImage = { size: number; buffer: Buffer };
const imageBody = {
  schema: {
    type: 'object' as const,
    required: ['image'],
    properties: { image: { type: 'string' as const, format: 'binary', description: 'JPEG or PNG file, up to 2 MiB.' } },
  },
};

@Controller()
@ApiTags('images')
export class UploadsController {
  constructor(private readonly uploads: ImageUploadService) {}

  @Post('restaurants/:id/image')
  @Roles('restaurant')
  @UseGuards(ImageUploadPolicyGuard)
  @SetMetadata(IMAGE_UPLOAD_RESOURCE, 'restaurant')
  @UseInterceptors(
    FileInterceptor('image', { limits: { fileSize: MAX_IMAGE_BYTES } }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiBody(imageBody)
  @ApiOperation({ summary: 'Upload a restaurant image and thumbnail' })
  uploadRestaurant(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new ImageSizeValidator({ maxSize: MAX_IMAGE_BYTES }),
          new ImageSignatureValidator({}),
        ],
      }),
    )
    file: UploadedImage,
  ) {
    return this.uploads.upload('restaurant', id, file.buffer);
  }

  @Post('dishes/:id/image')
  @Roles('restaurant')
  @UseGuards(ImageUploadPolicyGuard)
  @SetMetadata(IMAGE_UPLOAD_RESOURCE, 'dish')
  @UseInterceptors(
    FileInterceptor('image', { limits: { fileSize: MAX_IMAGE_BYTES } }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiBody(imageBody)
  @ApiOperation({ summary: 'Upload a dish image and thumbnail' })
  uploadDish(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new ImageSizeValidator({ maxSize: MAX_IMAGE_BYTES }),
          new ImageSignatureValidator({}),
        ],
      }),
    )
    file: UploadedImage,
  ) {
    return this.uploads.upload('dish', id, file.buffer);
  }
}
