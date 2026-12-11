import {
    Controller,
    Get,
    Post,
    Body,
    Query,
    Param,
    ParseIntPipe,
    UseGuards,
    Delete,
    Put,
    Patch,
} from '@nestjs/common';

import { LanguagesService } from './languages.service';
import { CreateLanguageDto } from './dto/create-language.dto';
import { SanctumGuard } from 'src/auth/guards/sanctum.guard';
import { CurrentUser } from 'src/auth/decorators/current-user.decorator';
import { Users } from 'src/entities/users.entity';
import { UpdateLanguageDto } from './dto/update-language.dto';

@Controller('languages')
@UseGuards(SanctumGuard)
export class LanguagesController {
    constructor(
        private readonly languagesService: LanguagesService,
    ) { }

    @Post()
    async create(
        @Body() dto: CreateLanguageDto,
        @CurrentUser() user: Users,
    ) {
        return this.languagesService.create(dto, user.id);
    }

    @Get()
    async findAll(
        @Query('page') page = '1',
        @Query('limit') limit = '20',
        @Query('search') search?: string,
    ) {
        return this.languagesService.findAll(
            Number(page),
            Number(limit),
            search,
        );
    }

    @Get(':id')
    async findOne(
        @Param('id', ParseIntPipe) id: number,
    ) {
        return this.languagesService.findOne(id);
    }
    @Patch(':id')
    async update(
        @Param('id', ParseIntPipe) id: number,
        @Body() dto: UpdateLanguageDto,
        @CurrentUser() user: Users,
    ) {
        return this.languagesService.update(id, dto, user.id);
    }
    @Delete(':id')
    async remove(
        @Param('id', ParseIntPipe) id: number,

    ) {
        return this.languagesService.remove(id);
    }
}