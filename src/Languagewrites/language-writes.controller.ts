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

import { LanguageWritesService } from './language-writes.service';

import { CreateLanguageWriteDto } from './dto/create-language-write.dto';
import { UpdateLanguageWriteDto } from './dto/update-language-write.dto';

import { SanctumGuard } from 'src/auth/guards/sanctum.guard';
import { CurrentUser } from 'src/auth/decorators/current-user.decorator';
import { Users } from 'src/entities/users.entity';

@Controller('language-writes')
@UseGuards(SanctumGuard)
export class LanguageWritesController {
  constructor(
    private readonly service: LanguageWritesService,
  ) {}

  // CREATE
  @Post()
  create(
    @Body() dto: CreateLanguageWriteDto,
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
    @Body() dto: UpdateLanguageWriteDto,
    @CurrentUser() user: Users,
  ) {
    return this.service.update(id, dto, user.id);
  }

  // DELETE
  @Delete(':id')
  remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: Users,
  ) {
    return this.service.remove(id, user.id);
  }
}