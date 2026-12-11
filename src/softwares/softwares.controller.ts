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

import { SoftwaresService } from './softwares.service';
import { CreateSoftwareDto } from './dto/create-software.dto';
import { UpdateSoftwareDto } from './dto/update-software.dto';

import { SanctumGuard } from 'src/auth/guards/sanctum.guard';
import { CurrentUser } from 'src/auth/decorators/current-user.decorator';
import { Users } from 'src/entities/users.entity';

@Controller('softwares')
@UseGuards(SanctumGuard)
export class SoftwaresController {
  constructor(
    private readonly softwaresService: SoftwaresService,
  ) {}

  @Post()
  create(
    @Body() dto: CreateSoftwareDto,
    @CurrentUser() user: Users,
  ) {
    return this.softwaresService.create(dto, user.id);
  }

  @Get()
  findAll(
    @Query('page') page = '1',
    @Query('limit') limit = '20',
    @Query('search') search?: string,
  ) {
    return this.softwaresService.findAll(
      Number(page),
      Number(limit),
      search,
    );
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.softwaresService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateSoftwareDto,
    @CurrentUser() user: Users,
  ) {
    return this.softwaresService.update(id, dto, user.id);
  }

  @Delete(':id')
  remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: Users,
  ) {
    return this.softwaresService.remove(id, user.id);
  }
}