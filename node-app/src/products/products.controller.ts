import {
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { Pagination } from 'nestjs-typeorm-paginate';
import { Roles } from 'nest-keycloak-connect';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Product } from './product.entity';
import { ProductsService } from './products.service';

@ApiTags('Products')
@ApiBearerAuth('OAuth2')
@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get('')
  @Roles({ roles: ['ProductsApiViewer'] })
  @ApiOperation({ summary: 'Список продуктів' })
  index(
    @Query('page') page = 1,
    @Query('limit') limit = 10,
  ): Promise<Pagination<Product>> {
    return this.productsService.paginate({ limit, page });
  }

  @Get(':id')
  @Roles({ roles: ['ProductsApiViewer'] })
  @ApiOperation({ summary: 'Продукт за id' })
  show(@Param('id') id: number): Promise<Product | null> {
    return this.productsService.findOne(id);
  }

  @Post('')
  @Roles({ roles: ['ProductsApiWriter'] })
  @ApiOperation({ summary: 'Створити продукт' })
  store(@Body() productData: Product): Promise<Product> {
    return this.productsService.create(productData);
  }

  @Put(':id')
  @Roles({ roles: ['ProductsApiWriter'] })
  @ApiOperation({ summary: 'Оновити продукт' })
  async update(
    @Param('id') id: number,
    @Body() productData: Partial<Product>,
  ): Promise<Product> {
    const product = await this.productsService.update(id, productData);
    if (!product) {
      throw new NotFoundException(`Product #${id} not found`);
    }
    return product;
  }

  @Delete(':id')
  @Roles({ roles: ['ProductsApiWriter'] })
  @ApiOperation({ summary: 'Видалити продукт' })
  async delete(@Param('id') id: number): Promise<void> {
    const result = await this.productsService.remove(id);
    if (result.affected === 0) {
      throw new NotFoundException(`Product #${id} not found`);
    }
  }
}
