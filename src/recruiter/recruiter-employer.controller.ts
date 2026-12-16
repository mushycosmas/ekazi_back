import {
    Body,
    Controller,
    Delete,
    Get,
    Param,
    ParseIntPipe,
    Patch,
    Post,
    Query,
    Req,
    UploadedFile,
    UseGuards,
    UseInterceptors,
} from '@nestjs/common';
import { RecruiterEmployersService } from './recruiter-employer.service';
import { CreateRecruiterEmployerDto } from './dto/create-recruiter-employer.dto';
import { SanctumGuard } from 'src/auth/guards/sanctum.guard';
import { CurrentUser } from 'src/auth/decorators/current-user.decorator';
import { Users } from 'src/entities/users.entity';
import { EmployerJobsService } from 'src/employer/services/employer-jobs.service';
import { ApplicantService } from 'src/applicants/applicant.service';
import { FileInterceptor } from '@nestjs/platform-express';
import { multerConfig } from 'src/common/upload/multer.config';
import { UpdateRecruiterEmployerDto } from './dto/update-recruiter-employer.dto';



@Controller('recruiter/employers')
@UseGuards(SanctumGuard)
export class RecruiterEmployersController {

    constructor(
        private readonly recruiterEmployersService:
            RecruiterEmployersService,
        private readonly employerJobsService: EmployerJobsService,
        private readonly applicantService: ApplicantService,
    ) { }


    // =========================================================
    // CREATE EMPLOYER
    // =========================================================

    // @Post()
    // async createEmployer(
    //     @CurrentUser() user: Users,
    //     @Body() dto: CreateRecruiterEmployerDto,
    // ) {

    //     const recruiterId =
    //         Number(user.id);

    //     return this.recruiterEmployersService
    //         .createEmployer(
    //             recruiterId,
    //             dto,
    //         );

    // }
    @Post()
    @UseInterceptors(
        FileInterceptor(
            'logo',
            multerConfig('company/descriptions'),
        ),
    )
    async createEmployer(
        @CurrentUser() user: Users,
        @Body() dto: CreateRecruiterEmployerDto,
        @UploadedFile() file?: Express.Multer.File,
    ) {
        const recruiterId = Number(user.client_id);

        return this.recruiterEmployersService.createEmployer(
            recruiterId,
            dto,
            file,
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
      ;
        const recruiterId =
            Number(user.client_id);
      

        return this.recruiterEmployersService
            .getMyEmployers(
                Number(user.client_id),
                Number(page),
                Number(limit),
                search,
            );

    }

    @Get('jobs')
    myJobs(
        @CurrentUser() user: Users,
        @Query('client_id') clientId?: string,
        @Query('page') page = '1',
        @Query('limit') limit = '20',
        @Query('search') search?: string,
        @Query('industryId') industryId?: string,
        @Query('status') status?: string,
    ) {
        console.log('>>> MY JOBS CONTROLLER REACHED');
        console.log('>>> client_id:', clientId);
        console.log('>>> user:', user?.id);

        return this.employerJobsService.myjobs(user, {
            client_id: clientId ? Number(clientId) : undefined,
            page: Number(page),
            limit: Number(limit),
            search,
            industryId: industryId ? Number(industryId) : undefined,
            status: status as
                | 'active'
                | 'expired'
                | 'today'
                | 'all',
        });
    }
    @Get('jobs/:id')
    async myJobDetail(
        @CurrentUser() user: Users,

        @Param('id', ParseIntPipe)
        id: number,

        @Query('client_id')
        clientId?: string,
    ) {
        return this.employerJobsService.myJobDetail(
            user,
            id,
            clientId
                ? Number(clientId)
                : undefined,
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
            Number(user.client_id);

        return this.recruiterEmployersService
            .getMyEmployer(
                recruiterId,
                clientId,
            );

    }
    // =========================================================
    // UPDATE EMPLOYER
    // =========================================================

    @Patch(':clientId')
    @UseInterceptors(
        FileInterceptor(
            'logo',
            multerConfig('company/descriptions'),
        ),
    )
    async updateEmployer(
        @CurrentUser() user: Users,

        @Param('clientId', ParseIntPipe)
        clientId: number,

        @Body() dto: UpdateRecruiterEmployerDto,

        @UploadedFile() file?: Express.Multer.File,
    ) {
        const recruiterId = Number(user.client_id);

        return this.recruiterEmployersService.updateEmployer(
            recruiterId,
            clientId,
            dto,
            file,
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
            Number(user.client_id);

        return this.recruiterEmployersService
            .removeEmployer(
                recruiterId,
                clientId,
            );

    }

    @Get(':clientId/applicants')
    async getApplicantsByClient(
        @Param('clientId', ParseIntPipe) clientId: number,
    ) {
        return this.applicantService.getApplicantsByClientId(clientId);
    }


}