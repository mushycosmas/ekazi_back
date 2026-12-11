 import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Query,
  Param,
  ParseIntPipe,
  UseGuards,
  Patch,
} from '@nestjs/common';

import { LanguagesReadsService } from './languages-reads.service';

import { CreateLanguageReadDto } from './dto/create-language-read.dto';
import { UpdateLanguageReadDto } from './dto/update-language-read.dto';

import { SanctumGuard } from 'src/auth/guards/sanctum.guard';
import { CurrentUser } from 'src/auth/decorators/current-user.decorator';
import { Users } from 'src/entities/users.entity';

@Controller('language-reads')
@UseGuards(SanctumGuard)
export class LanguageReadsController {
  constructor(
    private readonly languagesReadsService: LanguagesReadsService,
  ) {}

  // CREATE
  @Post()
  async create(
    @Body() dto: CreateLanguageReadDto,
    @CurrentUser() user: Users,
  ) {
    return this.languagesReadsService.create(dto, user.id);
  }

  // FIND ALL
  @Get()
  async findAll(
    @Query('page') page = '1',
    @Query('limit') limit = '20',
    @Query('search') search?: string,
  ) {
    return this.languagesReadsService.findAll(
      Number(page),
      Number(limit),
      search,
    );
  }

  // FIND ONE
  @Get(':id')
  async findOne(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.languagesReadsService.findOne(id);
  }

  // UPDATE
  @Patch(':id')
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateLanguageReadDto,
    @CurrentUser() user: Users,
  ) {
    return this.languagesReadsService.update(
      id,
      dto,
      user.id,
    );
  }

  // DELETE
  @Delete(':id')
  async remove(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.languagesReadsService.remove(id);
  }
}