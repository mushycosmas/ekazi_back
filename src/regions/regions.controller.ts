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
} from '@nestjs/common';

import { RegionsService } from './regions.service';
import { CreateRegionDto } from './dto/create-region.dto';
import { UpdateRegionDto } from './dto/update-region.dto';

@Controller('regions')
export class RegionsController {

    constructor(
        private readonly regionsService: RegionsService,
    ) {}

    @Post()
    create(
        @Body() createRegionDto: CreateRegionDto,
    ) {
        return this.regionsService.create(createRegionDto);
    }

    @Get()
    findAll(
        @Query('page') page = '1',
        @Query('limit') limit = '20',
        @Query('search') search?: string,
    ) {
        return this.regionsService.findAll(
            Number(page),
            Number(limit),
            search,
        );
    }

    @Get(':id')
    findOne(
        @Param('id', ParseIntPipe) id: number,
    ) {
        return this.regionsService.findOne(id);
    }

    @Put(':id')
    update(
        @Param('id', ParseIntPipe) id: number,
        @Body() updateRegionDto: UpdateRegionDto,
    ) {
        return this.regionsService.update(id, updateRegionDto);
    }

    @Delete(':id')
    remove(
        @Param('id', ParseIntPipe) id: number,
    ) {
        return this.regionsService.remove(id);
    }
}