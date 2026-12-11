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

import { PersonalitiesService } from './personalities.service';
import { CreatePersonalityDto } from './dto/create-personality.dto';
import { UpdatePersonalityDto } from './dto/update-personality.dto';

import { SanctumGuard } from 'src/auth/guards/sanctum.guard';
import { CurrentUser } from 'src/auth/decorators/current-user.decorator';
import { Users } from 'src/entities/users.entity';

@Controller('personalities')
@UseGuards(SanctumGuard)
export class PersonalitiesController {
  constructor(
    private readonly personalitiesService: PersonalitiesService,
  ) {}

  // CREATE
  @Post()
  create(
    @Body() dto: CreatePersonalityDto,
    @CurrentUser() user: Users,
  ) {
    return this.personalitiesService.create(dto, user.id);
  }

  // FIND ALL
  @Get()
  findAll(
    @Query('page') page = '1',
    @Query('limit') limit = '20',
    @Query('search') search?: string,
  ) {
    return this.personalitiesService.findAll(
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
    return this.personalitiesService.findOne(id);
  }

  // UPDATE
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdatePersonalityDto,
    @CurrentUser() user: Users,
  ) {
    return this.personalitiesService.update(
      id,
      dto,
      user.id,
    );
  }

  // DELETE
  @Delete(':id')
  remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: Users,
  ) {
    return this.personalitiesService.remove(id, user.id);
  }
}