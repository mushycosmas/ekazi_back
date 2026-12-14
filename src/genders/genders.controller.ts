 import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  ParseIntPipe,
  UseGuards,
  Patch,
} from '@nestjs/common';

import { GendersService } from './genders.service';
import { CreateGenderDto } from './dto/create-gender.dto';
import { UpdateGenderDto } from './dto/update-gender.dto';

import { SanctumGuard } from 'src/auth/guards/sanctum.guard';
import { CurrentUser } from 'src/auth/decorators/current-user.decorator';
import { Users } from 'src/entities/users.entity';

@Controller('genders')

export class GendersController {
  constructor(
    private readonly gendersService: GendersService,
  ) {}

  @Post()
  @UseGuards(SanctumGuard)
  create(
    @Body() dto: CreateGenderDto,
    @CurrentUser() user: Users,
  ) {
    return this.gendersService.create(dto, user.id);
  }

  @Get()
  findAll() {
    return this.gendersService.findAll();
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.gendersService.findOne(id);
  }

  @Patch(':id')
  @UseGuards(SanctumGuard)
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateGenderDto,
    @CurrentUser() user: Users,
  ) {
    return this.gendersService.update(id, dto, user.id);
  }

  @Delete(':id')
  remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: Users,
  ) {
    return this.gendersService.remove(id, user.id);
  }
}