 import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  ParseIntPipe,
  UseGuards,
  Patch,
} from '@nestjs/common';

import { LanguageUnderstandsService } from './language-understands.service';

import { CreateLanguageUnderstandDto } from './dto/create-language-understand.dto';
import { UpdateLanguageUnderstandDto } from './dto/update-language-understand.dto';

import { SanctumGuard } from 'src/auth/guards/sanctum.guard';
import { CurrentUser } from 'src/auth/decorators/current-user.decorator';
import { Users } from 'src/entities/users.entity';

@Controller('language-understands')
@UseGuards(SanctumGuard)
export class LanguageUnderstandsController {
  constructor(
    private readonly service: LanguageUnderstandsService,
  ) {}

  // CREATE
  @Post()
  create(
    @Body() dto: CreateLanguageUnderstandDto,
    @CurrentUser() user: Users,
  ) {
    return this.service.create(dto, user.id);
  }

  // FIND ALL
  @Get()
  findAll(
    @Query('page') page = '1',
    @Query('limit') limit = '20',
    @Query('search') search?: string,
  ) {
    return this.service.findAll(
      Number(page),
      Number(limit),
      search,
    );
  }

  // FIND ONE
  @Get(':id')
  findOne(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.service.findOne(id);
  }

  // UPDATE
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateLanguageUnderstandDto,
    @CurrentUser() user: Users,
  ) {
    return this.service.update(id, dto, user.id);
  }

  // PERMANENT DELETE
  @Delete(':id')
  remove(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.service.remove(id);
  }
}