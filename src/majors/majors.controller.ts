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

import { MajorsService } from './majors.service';
import { CreateMajorDto } from './dto/create-major.dto';
import { UpdateMajorDto } from './dto/update-major.dto';

import { SanctumGuard } from 'src/auth/guards/sanctum.guard';
import { CurrentUser } from 'src/auth/decorators/current-user.decorator';
import { Users } from 'src/entities/users.entity';

@Controller('majors')
@UseGuards(SanctumGuard)
export class MajorsController {
  constructor(
    private readonly majorsService: MajorsService,
  ) {}

  // CREATE
  @Post()
  create(
    @Body() dto: CreateMajorDto,
    @CurrentUser() user: Users,
  ) {
    return this.majorsService.create(dto, user.id);
  }

  // FIND ALL
  @Get()
  findAll(
    @Query('page') page = '1',
    @Query('limit') limit = '20',
    @Query('search') search?: string,
  ) {
    return this.majorsService.findAll(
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
    return this.majorsService.findOne(id);
  }

  // UPDATE
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateMajorDto,
    @CurrentUser() user: Users,
  ) {
    return this.majorsService.update(
      id,
      dto,
      user.id,
    );
  }

  // DELETE
  @Delete(':id')
  remove(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.majorsService.remove(id);
  }
}