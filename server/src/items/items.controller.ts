import { Body, Controller, Get, Post } from '@nestjs/common';
import { ItemsService, type Item } from './items.service.js';

@Controller('items')
export class ItemsController {
  constructor(private readonly itemsService: ItemsService) {}

  @Get()
  findAll(): Item[] {
    return this.itemsService.findAll();
  }

  @Post()
  create(@Body('title') title: unknown): Item {
    return this.itemsService.create(title);
  }
}
