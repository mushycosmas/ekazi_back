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

import { SalaryRangesService } from './salary-ranges.service';
import { CreateSalaryRangeDto } from './dto/create-salary-range.dto';
import { UpdateSalaryRangeDto } from './dto/update-salary-range.dto';

@Controller('salary-ranges')
export class SalaryRangesController {
  constructor(
    private readonly salaryRangesService: SalaryRangesService,
  ) {}

  // CREATE
  @Post()
  create(@Body() dto: CreateSalaryRangeDto) {
    return this.salaryRangesService.create(dto);
  }

  // FIND ALL
  @Get()
  findAll(
    @Query('page') page = '1',
    @Query('limit') limit = '20',
    @Query('search') search?: string,
  ) {
    return this.salaryRangesService.findAll(
      Number(page),
      Number(limit),
      search,
    );
  }

  // FIND ONE
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.salaryRangesService.findOne(id);
  }

  // UPDATE
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateSalaryRangeDto,
  ) {
    return this.salaryRangesService.update(id, dto);
  }

  // DELETE
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.salaryRangesService.remove(id);
  }
}