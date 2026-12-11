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

import { CollegesService } from './colleges.service';
import { CreateCollegeDto } from './dto/create-college.dto';
import { UpdateCollegeDto } from './dto/update-college.dto';

import { SanctumGuard } from 'src/auth/guards/sanctum.guard';
import { CurrentUser } from 'src/auth/decorators/current-user.decorator';
import { Users } from 'src/entities/users.entity';

@Controller('colleges')
@UseGuards(SanctumGuard)
export class CollegesController {
    constructor(
        private readonly collegesService: CollegesService,
    ) { }

    @Post()
    create(
        @Body() dto: CreateCollegeDto,
        @CurrentUser() user: Users,
    ) {
        return this.collegesService.create(dto, user.id);
    }

    @Get()
    findAll(
        @Query('page') page = '1',
        @Query('limit') limit = '20',
        @Query('search') search?: string,
        @Query('regionId') regionId?: string,
    ) {
        return this.collegesService.findAll(
            Number(page),
            Number(limit),
            search,
            regionId !== undefined ? Number(regionId) : undefined,
        );
    }

    @Get(':id')
    findOne(@Param('id', ParseIntPipe) id: number) {
        return this.collegesService.findOne(id);
    }

    @Patch(':id')
    update(
        @Param('id', ParseIntPipe) id: number,
        @Body() dto: UpdateCollegeDto,
        @CurrentUser() user: Users,
    ) {
        return this.collegesService.update(id, dto, user.id);
    }

    @Delete(':id')
    remove(@Param('id', ParseIntPipe) id: number) {
        return this.collegesService.remove(id);
    }
}