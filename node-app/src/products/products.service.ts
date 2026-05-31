import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DeleteResult, Repository } from 'typeorm';
import {
  IPaginationOptions,
  paginate,
  Pagination,
} from 'nestjs-typeorm-paginate';
import { Product } from './product.entity';

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product)
    private repository: Repository<Product>,
  ) {}

  public create(productData: Product): Promise<Product> {
    return this.repository.save(productData);
  }

  public findAll(): Promise<Product[]> {
    return this.repository.find();
  }

  public findOne(id: number): Promise<Product | null> {
    return this.repository.findOneBy({ id });
  }

  public findByCategory(categoryId: number): Promise<Product[]> {
    return this.repository.findBy({ category_id: categoryId });
  }

  public async update(
    id: number,
    productData: Partial<Product>,
  ): Promise<Product | null> {
    await this.repository.update(id, productData);
    return this.findOne(id);
  }

  public remove(id: number): Promise<DeleteResult> {
    return this.repository.delete(id);
  }

  public paginate(
    options: IPaginationOptions,
  ): Promise<Pagination<Product>> {
    return paginate<Product>(this.repository, options);
  }
}
