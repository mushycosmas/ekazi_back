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

import { IndustriesService } from './industries.service';
import { CreateIndustryDto } from './dto/create-industry.dto';
import { UpdateIndustryDto } from './dto/update-industry.dto';
import { SanctumGuard } from 'src/auth/guards/sanctum.guard';
import { CurrentUser } from 'src/auth/decorators/current-user.decorator';
import { Users } from 'src/entities/users.entity';

@Controller('industries')

export class IndustriesController {

    constructor(
        private readonly industriesService: IndustriesService,
    ) {}

    @Post()
    @UseGuards(SanctumGuard)
    create(
        @CurrentUser() user: Users,
        @Body() createIndustryDto: CreateIndustryDto,
    ) {
        return this.industriesService.create(createIndustryDto ,user.id);
    }

    @Get()
    findAll(
        @Query('page') page = '1',
        @Query('limit') limit = '20',
        @Query('search') search?: string,
    ) {
        return this.industriesService.findAll(
            Number(page),
            Number(limit),
            search,
        );
    }

    @Get(':id')
    findOne(
        @Param('id', ParseIntPipe) id: number,
    ) {
        return this.industriesService.findOne(id);
    }

    @Patch(':id')
    update(
        @Param('id', ParseIntPipe) id: number,
        @Body() updateIndustryDto: UpdateIndustryDto,
    ) {
        return this.industriesService.update(id, updateIndustryDto);
    }

    @Delete(':id')
    remove(
        @Param('id', ParseIntPipe) id: number,
    ) {
        return this.industriesService.remove(id);
    }
}