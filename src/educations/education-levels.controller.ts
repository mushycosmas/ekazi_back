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
    Req,
    UseGuards,
    Patch,
} from '@nestjs/common';

import { Request } from 'express';

import { EducationLevelsService } from './education-levels.service';
import { CreateEducationLevelDto } from './dto/create-education-level.dto';
import { UpdateEducationLevelDto } from './dto/update-education-level.dto';
import { SanctumGuard } from 'src/auth/guards/sanctum.guard';
import { CurrentUser } from 'src/auth/decorators/current-user.decorator';
import { Users } from 'src/entities/users.entity';

@Controller('education-levels')
 @UseGuards(SanctumGuard)
export class EducationLevelsController {

    constructor(
        private readonly educationLevelsService: EducationLevelsService,
    ) {}

    @Post()
    create(
        @Body() dto: CreateEducationLevelDto,
        @CurrentUser() user: Users,
    ) {
        return this.educationLevelsService.create(
            dto,
            Number(user.id),
        );
    }

    @Get()
    findAll(
        @Query('page') page = '1',
        @Query('limit') limit = '20',
        @Query('search') search?: string,
    ) {
        return this.educationLevelsService.findAll(
            Number(page),
            Number(limit),
            search,
        );
    }

    @Get(':id')
    findOne(
        @Param('id', ParseIntPipe) id: number,
    ) {
        return this.educationLevelsService.findOne(id);
    }

    @Patch(':id')
    update(
        @Param('id', ParseIntPipe) id: number,
        @Body() dto: UpdateEducationLevelDto,
       @CurrentUser() user: Users,
    ) {
        return this.educationLevelsService.update(
            id,
            dto,
            Number(user.id),
        );
    }

    @Delete(':id')
    remove(
        @Param('id', ParseIntPipe) id: number,
       @CurrentUser() user: Users,
    ) {
        return this.educationLevelsService.remove(
            id,
            Number(user.id),
        );
    }
}