import { Injectable, Inject } from '@nestjs/common';
import { eq, and } from 'drizzle-orm';
import { NeonHttpDatabase } from 'drizzle-orm/neon-http';
import { DRIZZLE } from '@/database/database.module';
import * as schema from '@/database/schema';

@Injectable()
export class CartService {
  constructor(
    @Inject(DRIZZLE) private db: NeonHttpDatabase<typeof schema>,
  ) {}

  async findAll(userId: number) {
    return this.db.query.cart.findMany({
      where: eq(schema.cart.userId, userId),
      with: {
        product: {
          with: {
            brand: true,
          },
        },
      },
    });
  }

  async addItem(userId: number, productId: number, quantity: number) {
    const existing = await this.db.query.cart.findFirst({
      where: and(
        eq(schema.cart.userId, userId),
        eq(schema.cart.productId, productId),
      ),
    });

    if (existing) {
      const [updated] = await this.db
        .update(schema.cart)
        .set({ quantity: existing.quantity + quantity })
        .where(eq(schema.cart.id, existing.id))
        .returning();
      return updated;
    }

    const [cartItem] = await this.db
      .insert(schema.cart)
      .values({ userId, productId, quantity })
      .returning();

    return cartItem;
  }

  async updateQuantity(userId: number, productId: number, quantity: number) {
    const [updated] = await this.db
      .update(schema.cart)
      .set({ quantity })
      .where(
        and(
          eq(schema.cart.userId, userId),
          eq(schema.cart.productId, productId),
        ),
      )
      .returning();

    return updated;
  }

  async removeItem(userId: number, productId: number) {
    await this.db
      .delete(schema.cart)
      .where(
        and(
          eq(schema.cart.userId, userId),
          eq(schema.cart.productId, productId),
        ),
      );

    return { message: 'Item removed from cart' };
  }

  async clearCart(userId: number) {
    await this.db.delete(schema.cart).where(eq(schema.cart.userId, userId));
    return { message: 'Cart cleared' };
  }
}
