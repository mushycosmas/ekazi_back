 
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
  DefaultValuePipe,
} from '@nestjs/common';

import { NonUserApplicationsService } from './non-user-applications.service';

import { CreateNonUserApplicationDto } from './dto/create-non-user-application.dto';
import { UpdateNonUserApplicationDto } from './dto/update-non-user-application.dto';
import { AddNonUserApplicationFilesDto } from './dto/add-non-user-application-files.dto';

@Controller('non-user-applications')
export class NonUserApplicationsController {
  constructor(
    private readonly applicationsService: NonUserApplicationsService,
  ) {}

  // CREATE
  @Post()
  create(@Body() dto: CreateNonUserApplicationDto) {
    return this.applicationsService.create(dto);
  }

  // GET ALL
  @Get()
  findAll(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe)
    page: number,

    @Query('limit', new DefaultValuePipe(10), ParseIntPipe)
    limit: number,

    @Query('job_id')
    job_id?: string,

    @Query('applicant_email')
    applicant_email?: string,
  ) {
    return this.applicationsService.findAll(
      page,
      limit,
      job_id ? Number(job_id) : undefined,
      applicant_email,
    );
  }

  // GET SINGLE
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.applicationsService.findOne(id);
  }

  

  
 
}
