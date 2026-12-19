import { BadRequestException, Injectable } from '@nestjs/common';

export interface Item {
  id: number;
  title: string;
}

@Injectable()
export class ItemsService {
  private readonly items: Item[] = [];

  findAll(): Item[] {
    return this.items;
  }

  create(title: unknown): Item {
    if (typeof title !== 'string' || title.trim() === '') {
      throw new BadRequestException('Название книги должно быть непустой строкой');
    }

    const item = { id: this.items.length + 1, title: title.trim() };
    this.items.push(item);
    return item;
  }
}
