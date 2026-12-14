 import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  ParseIntPipe,
  UseGuards,
  Patch,
} from '@nestjs/common';

import { PositionLevelsService } from './position-levels.service';
import { CreatePositionLevelDto } from './dto/create-position-level.dto';
import { UpdatePositionLevelDto } from './dto/update-position-level.dto';

import { SanctumGuard } from 'src/auth/guards/sanctum.guard';
import { CurrentUser } from 'src/auth/decorators/current-user.decorator';
import { Users } from 'src/entities/users.entity';

@Controller('position-levels')
@UseGuards(SanctumGuard)
export class PositionLevelsController {
  constructor(
    private readonly service: PositionLevelsService,
  ) {}

  @Post()
  create(
    @Body() dto: CreatePositionLevelDto,
    @CurrentUser() user: Users,
  ) {
    return this.service.create(dto, user.id);
  }

  @Get()
  findAll() {
    return this.service.findAll();
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdatePositionLevelDto,
    @CurrentUser() user: Users,
  ) {
    return this.service.update(id, dto, user.id);
  }

 @Delete(':id')
remove(@Param('id', ParseIntPipe) id: number) {
  return this.service.remove(id);
}
}