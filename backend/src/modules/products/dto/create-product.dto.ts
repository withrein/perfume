import {
  IsString,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsBoolean,
  IsArray,
  Min,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateProductDto {
  @ApiProperty({ example: 'Chanel No. 5' })
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiProperty({ example: 'chanel-no-5' })
  @IsString()
  @IsNotEmpty()
  slug!: string;

  @ApiProperty({ example: 'Iconic feminine fragrance...' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ example: 'Classic scent' })
  @IsString()
  @IsOptional()
  shortDescription?: string;

  @ApiProperty({ example: 1 })
  @IsNumber()
  @IsNotEmpty()
  brandId!: number;

  @ApiProperty({ example: 1 })
  @IsNumber()
  @IsNotEmpty()
  categoryId!: number;

  @ApiProperty({ example: 299.99 })
  @IsNumber()
  @Min(0)
  price!: number;

  @ApiProperty({ example: 399.99, required: false })
  @IsNumber()
  @IsOptional()
  compareAtPrice?: number;

  @ApiProperty({ example: 150.00, required: false })
  @IsNumber()
  @IsOptional()
  cost?: number;

  @ApiProperty({ example: 'CH5-100ML' })
  @IsString()
  @IsOptional()
  sku?: string;

  @ApiProperty({ example: 100 })
  @IsNumber()
  @Min(0)
  stock!: number;

  @ApiProperty({ example: '100' })
  @IsString()
  @IsOptional()
  size?: string;

  @ApiProperty({ example: 'ml' })
  @IsString()
  @IsOptional()
  sizeUnit?: string;

  @ApiProperty({ example: 'Eau de Parfum' })
  @IsString()
  @IsOptional()
  concentration?: string;

  @ApiProperty({ example: 'female' })
  @IsString()
  @IsOptional()
  gender?: 'male' | 'female' | 'unisex';

  @ApiProperty({ example: ['https://example.com/image1.jpg'] })
  @IsArray()
  @IsOptional()
  images?: string[];

  @ApiProperty({ example: true })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @ApiProperty({ example: false })
  @IsBoolean()
  @IsOptional()
  isFeatured?: boolean;
}
