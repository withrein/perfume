import { Controller, Get, Post, Patch, Delete, Body, UseGuards, Param } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { CartService } from '../services/cart.service';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { CurrentUser } from '@/common/decorators/current-user.decorator';

@ApiTags('cart')
@Controller('cart')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class CartController {
  constructor(private readonly cartService: CartService) {}

  @Get()
  @ApiOperation({ summary: 'Get user cart' })
  findAll(@CurrentUser() user: any) {
    return this.cartService.findAll(user.id);
  }

  @Post()
  @ApiOperation({ summary: 'Add item to cart' })
  addItem(
    @CurrentUser() user: any,
    @Body() body: { productId: number; quantity: number },
  ) {
    return this.cartService.addItem(user.id, body.productId, body.quantity);
  }

  @Patch(':productId')
  @ApiOperation({ summary: 'Update cart item quantity' })
  updateQuantity(
    @CurrentUser() user: any,
    @Param('productId') productId: string,
    @Body() body: { quantity: number },
  ) {
    return this.cartService.updateQuantity(user.id, +productId, body.quantity);
  }

  @Delete(':productId')
  @ApiOperation({ summary: 'Remove item from cart' })
  removeItem(@CurrentUser() user: any, @Param('productId') productId: string) {
    return this.cartService.removeItem(user.id, +productId);
  }

  @Delete()
  @ApiOperation({ summary: 'Clear cart' })
  clearCart(@CurrentUser() user: any) {
    return this.cartService.clearCart(user.id);
  }
}
