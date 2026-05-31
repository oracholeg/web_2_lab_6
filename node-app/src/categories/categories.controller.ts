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
import { Category } from './category.entity';
import { CategoriesService } from './categories.service';
import { ProductsService } from '../products/products.service';
import { Product } from '../products/product.entity';

@ApiTags('Categories')
@ApiBearerAuth('OAuth2')
@Controller('categories')
export class CategoriesController {
  constructor(
    private readonly categoriesService: CategoriesService,
    private readonly productsService: ProductsService,
  ) {}

  @Get('')
  @Roles({ roles: ['ProductsApiViewer'] })
  @ApiOperation({ summary: 'Список категорій' })
  index(
    @Query('page') page = 1,
    @Query('limit') limit = 10,
  ): Promise<Pagination<Category>> {
    return this.categoriesService.paginate({ limit, page });
  }

  @Get(':id/products')
  @Roles({ roles: ['ProductsApiViewer'] })
  @ApiOperation({ summary: 'Продукти категорії' })
  categoryProducts(@Param('id') id: number): Promise<Product[]> {
    return this.productsService.findByCategory(id);
  }

  @Get(':id')
  @Roles({ roles: ['ProductsApiViewer'] })
  @ApiOperation({ summary: 'Категорія за id' })
  show(@Param('id') id: number): Promise<Category | null> {
    return this.categoriesService.findOne(id);
  }

  @Post('')
  @Roles({ roles: ['ProductsApiWriter'] })
  @ApiOperation({ summary: 'Створити категорію' })
  store(@Body() categoryData: Category): Promise<Category> {
    return this.categoriesService.create(categoryData);
  }

  @Put(':id')
  @Roles({ roles: ['ProductsApiWriter'] })
  @ApiOperation({ summary: 'Оновити категорію' })
  async update(
    @Param('id') id: number,
    @Body() categoryData: Partial<Category>,
  ): Promise<Category> {
    const category = await this.categoriesService.update(id, categoryData);
    if (!category) {
      throw new NotFoundException(`Category #${id} not found`);
    }
    return category;
  }

  @Delete(':id')
  @Roles({ roles: ['ProductsApiWriter'] })
  @ApiOperation({ summary: 'Видалити категорію' })
  async delete(@Param('id') id: number): Promise<void> {
    const result = await this.categoriesService.remove(id);
    if (result.affected === 0) {
      throw new NotFoundException(`Category #${id} not found`);
    }
  }
}
