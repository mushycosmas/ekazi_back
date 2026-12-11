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

import { CulturesService } from './cultures.service';
import { CreateCultureDto } from './dto/create-culture.dto';
import { UpdateCultureDto } from './dto/update-culture.dto';

import { SanctumGuard } from 'src/auth/guards/sanctum.guard';
import { CurrentUser } from 'src/auth/decorators/current-user.decorator';
import { Users } from 'src/entities/users.entity';

@Controller('cultures')
@UseGuards(SanctumGuard)
export class CulturesController {
  constructor(
    private readonly culturesService: CulturesService,
  ) {}

  @Post()
  create(
    @Body() dto: CreateCultureDto,
    @CurrentUser() user: Users,
  ) {
    return this.culturesService.create(dto, user.id);
  }

  @Get()
  findAll(
    @Query('page') page = '1',
    @Query('limit') limit = '20',
    @Query('search') search?: string,
  ) {
    return this.culturesService.findAll(
      Number(page),
      Number(limit),
      search,
    );
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.culturesService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateCultureDto,
    @CurrentUser() user: Users,
  ) {
    return this.culturesService.update(id, dto, user.id);
  }

  @Delete(':id')
  remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: Users,
  ) {
    return this.culturesService.remove(id, user.id);
  }
}