import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ProductQueryDto } from './dto/product-query.dto';
import { CatalogService } from './catalog.service';

@ApiTags('catalog')
@Controller('products')
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}
  @Get() search(@Query() query: ProductQueryDto) { return this.catalog.query(query); }
  @Get(':id') get(@Param('id') id: string) { return this.catalog.findById(id); }
}
