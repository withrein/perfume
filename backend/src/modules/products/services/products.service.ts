import { Injectable, NotFoundException, Inject } from '@nestjs/common';
import { eq, desc, ilike, and } from 'drizzle-orm';
import { NeonHttpDatabase } from 'drizzle-orm/neon-http';
import { DRIZZLE } from '@/database/database.module';
import * as schema from '@/database/schema';
import { CreateProductDto } from '../dto/create-product.dto';

@Injectable()
export class ProductsService {
  constructor(
    @Inject(DRIZZLE) private db: NeonHttpDatabase<typeof schema>,
  ) {}

  async create(createProductDto: CreateProductDto) {
    const [product] = await this.db
      .insert(schema.products)
      .values({
        ...createProductDto,
        price: createProductDto.price.toString(),
        compareAtPrice: createProductDto.compareAtPrice?.toString(),
        cost: createProductDto.cost?.toString(),
      })
      .returning();

    return this.findOne(product.id);
  }

  async findAll(params?: {
    categoryId?: number;
    brandId?: number;
    search?: string;
    limit?: number;
    offset?: number;
  }) {
    const conditions = [];

    if (params?.categoryId) {
      conditions.push(eq(schema.products.categoryId, params.categoryId));
    }
    if (params?.brandId) {
      conditions.push(eq(schema.products.brandId, params.brandId));
    }
    if (params?.search) {
      conditions.push(ilike(schema.products.name, `%${params.search}%`));
    }

    const products = await this.db.query.products.findMany({
      where: conditions.length > 0 ? and(...conditions) : undefined,
      with: {
        brand: true,
        category: true,
      },
      orderBy: [desc(schema.products.createdAt)],
      limit: params?.limit || 50,
      offset: params?.offset || 0,
    });

    return products;
  }

  async findOne(id: number) {
    const product = await this.db.query.products.findFirst({
      where: eq(schema.products.id, id),
      with: {
        brand: true,
        category: true,
        reviews: {
          with: {
            user: true,
          },
        },
      },
    });

    if (!product) {
      throw new NotFoundException(`Product with ID ${id} not found`);
    }

    return product;
  }

  async findBySlug(slug: string) {
    const product = await this.db.query.products.findFirst({
      where: eq(schema.products.slug, slug),
      with: {
        brand: true,
        category: true,
        reviews: {
          with: {
            user: true,
          },
        },
      },
    });

    if (!product) {
      throw new NotFoundException(`Product with slug ${slug} not found`);
    }

    return product;
  }

  async update(id: number, updateProductDto: Partial<CreateProductDto>) {
    const updateData: Record<string, unknown> = { ...updateProductDto };
    if (updateProductDto.price !== undefined) {
      updateData.price = updateProductDto.price.toString();
    }
    if (updateProductDto.compareAtPrice !== undefined) {
      updateData.compareAtPrice = updateProductDto.compareAtPrice.toString();
    }
    if (updateProductDto.cost !== undefined) {
      updateData.cost = updateProductDto.cost.toString();
    }
    const [updated] = await this.db
      .update(schema.products)
      .set(updateData)
      .where(eq(schema.products.id, id))
      .returning();

    if (!updated) {
      throw new NotFoundException(`Product with ID ${id} not found`);
    }

    return this.findOne(id);
  }

  async remove(id: number) {
    const [deleted] = await this.db
      .delete(schema.products)
      .where(eq(schema.products.id, id))
      .returning();

    if (!deleted) {
      throw new NotFoundException(`Product with ID ${id} not found`);
    }

    return { message: 'Product deleted successfully' };
  }

  async updateStock(id: number, quantity: number) {
    const product = await this.findOne(id);
    const newStock = product.stock + quantity;

    await this.db
      .update(schema.products)
      .set({ stock: newStock })
      .where(eq(schema.products.id, id));

    return this.findOne(id);
  }
}
