import { Body, Controller, Delete, Get, Param, ParseIntPipe, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CartService } from './cart.service';
import { CartItemDto } from './dto/cart-item.dto';

@ApiTags('carts')
@Controller('carts')
export class CartController {
  constructor(private readonly carts: CartService) {}
  @Post() create() { return this.carts.create(); }
  @Get(':id') get(@Param('id', ParseUUIDPipe) id: string) { return this.carts.get(id); }
  @Post(':id/items') add(@Param('id', ParseUUIDPipe) id: string, @Body() dto: CartItemDto) { return this.carts.add(id, dto); }
  @Patch(':id/items/:productId') update(@Param('id', ParseUUIDPipe) id: string, @Param('productId', ParseUUIDPipe) productId: string, @Body('quantity', ParseIntPipe) quantity: number) { return this.carts.update(id, productId, quantity); }
  @Delete(':id/items/:productId') remove(@Param('id', ParseUUIDPipe) id: string, @Param('productId', ParseUUIDPipe) productId: string) { return this.carts.remove(id, productId); }
}
