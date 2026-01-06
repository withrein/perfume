import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Inject,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { eq, desc } from 'drizzle-orm';
import { NeonHttpDatabase } from 'drizzle-orm/neon-http';
import { DRIZZLE } from '@/database/database.module';
import * as schema from '@/database/schema';
import { CreateOrderDto } from '../dto/create-order.dto';
import { QPayService } from '@/modules/qpay/services/qpay.service';

@Injectable()
export class OrdersService {
  constructor(
    @Inject(DRIZZLE) private db: NeonHttpDatabase<typeof schema>,
    private qpayService: QPayService,
    private configService: ConfigService,
  ) {}

  async create(userId: number, createOrderDto: CreateOrderDto) {
    // Validate products and calculate totals
    let subtotal = 0;
    const orderItemsData = [];

    for (const item of createOrderDto.items) {
      const product = await this.db.query.products.findFirst({
        where: eq(schema.products.id, item.productId),
      });

      if (!product) {
        throw new NotFoundException(
          `Product with ID ${item.productId} not found`,
        );
      }

      if (product.stock < item.quantity) {
        throw new BadRequestException(
          `Insufficient stock for product ${product.name}`,
        );
      }

      const itemPrice = parseFloat(product.price);
      const itemSubtotal = itemPrice * item.quantity;
      subtotal += itemSubtotal;

      orderItemsData.push({
        productId: product.id,
        productName: product.name,
        productImage: product.images?.[0] || null,
        sku: product.sku,
        price: product.price,
        quantity: item.quantity,
        subtotal: itemSubtotal.toFixed(2),
      });
    }

    // Get shipping address if provided
    let shippingAddressData = null;
    if (createOrderDto.addressId) {
      const address = await this.db.query.addresses.findFirst({
        where: eq(schema.addresses.id, createOrderDto.addressId),
      });
      if (address) {
        shippingAddressData = {
          fullName: address.fullName,
          phone: address.phone,
          addressLine1: address.addressLine1,
          addressLine2: address.addressLine2 || undefined,
          city: address.city,
          state: address.state || undefined,
          postalCode: address.postalCode || undefined,
          country: address.country,
        };
      }
    }

    // Calculate totals
    const shippingCost = 0; // You can add shipping calculation logic
    const tax = 0; // You can add tax calculation logic
    const total = subtotal + shippingCost + tax;

    // Generate order number
    const orderNumber = `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;

    // Create order
    const [order] = await this.db
      .insert(schema.orders)
      .values({
        orderNumber,
        userId,
        addressId: createOrderDto.addressId,
        status: 'pending',
        subtotal: subtotal.toFixed(2),
        tax: tax.toFixed(2),
        shippingCost: shippingCost.toFixed(2),
        total: total.toFixed(2),
        notes: createOrderDto.notes,
        shippingAddress: shippingAddressData,
      })
      .returning();

    // Create order items
    for (const itemData of orderItemsData) {
      await this.db.insert(schema.orderItems).values({
        orderId: order.id,
        ...itemData,
      });

      // Update product stock
      const product = await this.db.query.products.findFirst({
        where: eq(schema.products.id, itemData.productId),
      });
      if (product) {
        await this.db
          .update(schema.products)
          .set({ stock: product.stock - itemData.quantity })
          .where(eq(schema.products.id, itemData.productId));
      }
    }

    // Create QPay invoice
    const frontendUrl =
      this.configService.get('FRONTEND_URL') || 'http://localhost:3000';
    const callbackUrl = `${frontendUrl}/payment/callback`;

    const qpayInvoice = await this.qpayService.createInvoice(
      order.id,
      total,
      `Order ${orderNumber}`,
      callbackUrl,
    );

    return {
      order: await this.findOne(order.id),
      payment: {
        invoiceId: qpayInvoice.invoice_id,
        qrImage: qpayInvoice.qr_image,
        qrText: qpayInvoice.qr_text,
        urls: qpayInvoice.urls,
      },
    };
  }

  async findAll(userId?: number) {
    const orders = await this.db.query.orders.findMany({
      where: userId ? eq(schema.orders.userId, userId) : undefined,
      with: {
        items: {
          with: {
            product: true,
          },
        },
        payments: true,
      },
      orderBy: [desc(schema.orders.createdAt)],
    });

    return orders;
  }

  async findOne(id: number) {
    const order = await this.db.query.orders.findFirst({
      where: eq(schema.orders.id, id),
      with: {
        items: {
          with: {
            product: true,
          },
        },
        payments: true,
        user: true,
      },
    });

    if (!order) {
      throw new NotFoundException(`Order with ID ${id} not found`);
    }

    return order;
  }

  async updateStatus(id: number, status: string) {
    const [updated] = await this.db
      .update(schema.orders)
      .set({ status: status as any })
      .where(eq(schema.orders.id, id))
      .returning();

    if (!updated) {
      throw new NotFoundException(`Order with ID ${id} not found`);
    }

    return this.findOne(id);
  }
}
