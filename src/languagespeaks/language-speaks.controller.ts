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

import { LanguageSpeaksService } from './language-speaks.service';
import { CreateLanguageSpeakDto } from './dto/create-language-speak.dto';
import { UpdateLanguageSpeakDto } from './dto/update-language-speak.dto';

import { SanctumGuard } from 'src/auth/guards/sanctum.guard';
import { CurrentUser } from 'src/auth/decorators/current-user.decorator';
import { Users } from 'src/entities/users.entity';

@Controller('language-speaks')
@UseGuards(SanctumGuard)
export class LanguageSpeaksController {
  constructor(
    private readonly languageSpeaksService: LanguageSpeaksService,
  ) {}

  @Post()
  async create(
    @Body() dto: CreateLanguageSpeakDto,
    @CurrentUser() user: Users,
  ) {
    return this.languageSpeaksService.create(dto, user.id);
  }

  @Get()
  async findAll(
    @Query('page') page = '1',
    @Query('limit') limit = '20',
    @Query('search') search?: string,
  ) {
    return this.languageSpeaksService.findAll(
      Number(page),
      Number(limit),
      search,
    );
  }

  @Get(':id')
  async findOne(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.languageSpeaksService.findOne(id);
  }

  @Patch(':id')
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateLanguageSpeakDto,
    @CurrentUser() user: Users,
  ) {
    return this.languageSpeaksService.update(id, dto, user.id);
  }

  @Delete(':id')
  async remove(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.languageSpeaksService.remove(id);
  }
}