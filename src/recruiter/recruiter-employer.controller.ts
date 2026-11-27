import {
    Body,
    Controller,
    Delete,
    Get,
    Param,
    ParseIntPipe,
    Post,
    Query,
    Req,
    UseGuards,
} from '@nestjs/common';
import { RecruiterEmployersService } from './recruiter-employer.service';
import { CreateRecruiterEmployerDto } from './dto/create-recruiter-employer.dto';
import { SanctumGuard } from 'src/auth/guards/sanctum.guard';
import { CurrentUser } from 'src/auth/decorators/current-user.decorator';
import { Users } from 'src/entities/users.entity';



@Controller('recruiter/employers')
@UseGuards(SanctumGuard)
export class RecruiterEmployersController {

    constructor(
        private readonly recruiterEmployersService:
            RecruiterEmployersService,
    ) { }


    // =========================================================
    // CREATE EMPLOYER
    // =========================================================

    @Post()
    async createEmployer(
         @CurrentUser() user: Users,
        @Body() dto: CreateRecruiterEmployerDto,
    ) {

        const recruiterId =
            Number(user.id);

        return this.recruiterEmployersService
            .createEmployer(
                recruiterId,
                dto,
            );

    }


    // =========================================================
    // LIST MY EMPLOYERS
    // =========================================================

    @Get()
    async getMyEmployers(
      @CurrentUser() user: Users,

        @Query('page')
        page = 1,

        @Query('limit')
        limit = 20,

        @Query('search')
        search = '',
    ) {

        const recruiterId =
            Number(user.id);

        return this.recruiterEmployersService
            .getMyEmployers(
                recruiterId,
                Number(page),
                Number(limit),
                search,
            );

    }


    // =========================================================
    // GET ONE EMPLOYER
    // =========================================================

    @Get(':clientId')
    async getMyEmployer(
        @CurrentUser() user: Users,

        @Param(
            'clientId',
            ParseIntPipe,
        )
        clientId: number,
    ) {

        const recruiterId =
            Number(user.id);

        return this.recruiterEmployersService
            .getMyEmployer(
                recruiterId,
                clientId,
            );

    }


    // =========================================================
    // REMOVE EMPLOYER
    // =========================================================

    @Delete(':clientId')
    async removeEmployer(
       @CurrentUser() user: Users,

        @Param(
            'clientId',
            ParseIntPipe,
        )
        clientId: number,
    ) {

        const recruiterId =
            Number(user.id);

        return this.recruiterEmployersService
            .removeEmployer(
                recruiterId,
                clientId,
            );

    }

}