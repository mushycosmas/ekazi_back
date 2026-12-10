 import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  ParseIntPipe,
} from '@nestjs/common';

import { ProficienciesService } from './proficiencies.service';
import { CreateProficiencyDto } from './dto/create-proficiency.dto';
import { UpdateProficiencyDto } from './dto/update-proficiency.dto';

@Controller('proficiencies')
export class ProficienciesController {
  constructor(
    private readonly proficienciesService: ProficienciesService,
  ) {}

  // CREATE
  @Post()
  create(@Body() dto: CreateProficiencyDto) {
    return this.proficienciesService.create(dto);
  }

  // FIND ALL
  @Get()
  findAll(
    @Query('page') page = '1',
    @Query('limit') limit = '20',
    @Query('search') search?: string,
  ) {
    return this.proficienciesService.findAll(
      Number(page),
      Number(limit),
      search,
    );
  }

  // FIND ONE
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.proficienciesService.findOne(id);
  }

  // UPDATE
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateProficiencyDto,
  ) {
    return this.proficienciesService.update(id, dto);
  }

  // DELETE
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.proficienciesService.remove(id);
  }
}