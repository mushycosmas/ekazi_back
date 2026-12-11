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

import { CountriesService } from './countries.service';
import { CreateCountryDto } from './dto/create-country.dto';
import { UpdateCountryDto } from './dto/update-country.dto';
import { SanctumGuard } from 'src/auth/guards/sanctum.guard';
import { Users } from 'src/entities/users.entity';
import { CurrentUser } from 'src/auth/decorators/current-user.decorator';

@Controller('countries')

        
export class CountriesController {

    constructor(
        private readonly countriesService: CountriesService,
    ) {}

    @Post()
     @UseGuards(SanctumGuard)
    create(
       @CurrentUser() user: Users,
        @Body() createCountryDto: CreateCountryDto,
    ) {
        return this.countriesService.create(createCountryDto,user.id);
    }

    @Get()
    findAll(
        @Query('page') page = '1',
        @Query('limit') limit = '20',
        @Query('search') search?: string,
    ) {
        return this.countriesService.findAll(
            Number(page),
            Number(limit),
            search,
        );
    }

    @Get(':id')
    findOne(
        @Param('id', ParseIntPipe) id: number,
    ) {
        return this.countriesService.findOne(id);
    }

    @Patch(':id')
    update(
        @Param('id', ParseIntPipe) id: number,
        @Body() updateCountryDto: UpdateCountryDto,
    ) {
        return this.countriesService.update(id, updateCountryDto);
    }

    @Delete(':id')
    remove(
        @Param('id', ParseIntPipe) id: number,
    ) {
        return this.countriesService.remove(id);
    }
}