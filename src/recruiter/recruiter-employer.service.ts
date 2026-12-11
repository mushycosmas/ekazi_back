import {
    BadRequestException,
    ForbiddenException,
    Injectable,
    InternalServerErrorException,
    NotFoundException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';

import * as bcrypt from 'bcrypt';

import { ConfigService } from '@nestjs/config';
import { MailService } from 'src/mail/mail.service'
import { Users } from 'src/entities/users.entity';
import { Clients } from 'src/client/clients.entity';
import { ClientEmail } from 'src/client/entities/client-email.entity';
import { ClientPhone } from 'src/client/entities/client-phones.entity';
import { Role } from 'src/entities/role.entity';
import { CreateRecruiterEmployerDto } from './dto/create-recruiter-employer.dto';
import { ClientAddress } from 'src/client/entities/client-address.entity';
import { ClientDescription } from 'src/client/entities/client-descriptions.entity';
import { Jobs } from 'src/jobs/entities/job.entity';
import { ApplicantApplication } from 'src/entities/applicants/applicant-applicantions.entity';
import { UpdateRecruiterEmployerDto } from './dto/update-recruiter-employer.dto';


@Injectable()
export class RecruiterEmployersService {

    constructor(

        @InjectRepository(Users)
        private readonly usersRepository: Repository<Users>,

        @InjectRepository(Jobs)
        private readonly jobsRepository: Repository<Jobs>,

        @InjectRepository(ApplicantApplication)
        private readonly applicantApplicationRepository: Repository<ApplicantApplication>,

        @InjectRepository(Clients)
        private readonly clientsRepository: Repository<Clients>,

        @InjectRepository(ClientEmail)
        private readonly clientEmailRepository: Repository<ClientEmail>,

        @InjectRepository(ClientPhone)
        private readonly clientPhoneRepository: Repository<ClientPhone>,

        @InjectRepository(ClientAddress)
        private readonly addressRepository: Repository<ClientAddress>,

        @InjectRepository(ClientDescription)
        private readonly clientDescriptionRepository:
            Repository<ClientDescription>,

        @InjectRepository(Role)
        private readonly roleRepository: Repository<Role>,

        private readonly dataSource: DataSource,

        private readonly mailService: MailService,

        private readonly configService: ConfigService,

    ) { }


    // =========================================================
    // CREATE EMPLOYER
    // =========================================================

    async createEmployer(
        recruiterId: number,
        dto: CreateRecruiterEmployerDto,
        file?: Express.Multer.File,
    ) {

        const queryRunner =
            this.dataSource.createQueryRunner();

        await queryRunner.connect();
        await queryRunner.startTransaction();

        try {

            // =====================================================
            // CHECK RECRUITER
            // =====================================================

            const recruiter =
                await queryRunner.manager.findOne(
                    Users,
                    {
                        where: {
                            id: recruiterId,
                        },
                    },
                );

            if (!recruiter) {
                throw new NotFoundException(
                    'Recruiter account not found',
                );
            }


            // =====================================================
            // CHECK EMAIL
            // =====================================================

            const existingUser =
                await queryRunner.manager.findOne(
                    Users,
                    {
                        where: {
                            email: dto.email,
                        },
                    },
                );

            if (existingUser) {
                throw new BadRequestException(
                    'Email already exists',
                );
            }


            // =====================================================
            // FIND EMPLOYER ROLE
            // =====================================================

            const role =
                await queryRunner.manager.findOne(
                    Role,
                    {
                        where: {
                            name: 'Post Jobs Only',
                        },
                    },
                );

            if (!role) {
                throw new BadRequestException(
                    'Employer role "Post Jobs Only" not found',
                );
            }


            // =====================================================
            // GENERATE USERNAME
            // =====================================================

            const username =
                dto.email.trim().toLowerCase();


            // =====================================================
            // GENERATE PASSWORD
            // =====================================================

            const temporaryPassword =
                this.generateTemporaryPassword();


            // =====================================================
            // HASH PASSWORD
            // =====================================================

            const hashedPassword =
                await bcrypt.hash(
                    temporaryPassword,
                    12,
                );


            const now = new Date();


            // =====================================================
            // CREATE USER
            // =====================================================

            const user =
                queryRunner.manager.create(
                    Users,
                    {
                        username,

                        email:
                            dto.email,

                        temp_email:
                            dto.email,

                        password:
                            hashedPassword,

                        role_id:
                            role.id,

                        hide: false,

                        // Recruiter created account
                        // does not require email verification
                        verified: true,

                        email_verified_at:
                            now,

                        created_at:
                            now,

                        updated_at:
                            now,
                    },
                );

            await queryRunner.manager.save(user);


            // =====================================================
            // CREATE CLIENT
            // =====================================================

            const client =
                queryRunner.manager.create(
                    Clients,
                    {
                        recruiter_id:
                            recruiterId,

                        creator_id:
                            recruiterId,

                        updator_id:
                            recruiterId,

                      featured: true,

                        type_id:
                            dto.type_id ??
                            dto.type ??
                            undefined,

                        client_name:
                            dto.name,

                        first_name:
                            dto.first_name,

                        middle_name:
                            dto.middle_name,

                        last_name:
                            dto.last_name,

                        client_type:
                            dto.client_type,

                        additional_info:
                            dto.additional_info,

                        tin:
                            dto.tin,

                        business:
                            dto.business,

                        industry_id:
                            dto.industry_id ??
                            undefined,

                        company_size_id:
                            dto.company_size_id ??
                            undefined,

                        founded_year:
                            dto.founded_year
                                ? new Date(
                                    dto.founded_year,
                                )
                                : undefined,
                        // COMPANY LOGO
                        logo: file
                            ? `uploads/company/descriptions/${file.filename}`
                            : undefined,


                        country_id:
                            dto.country_id ??
                            undefined,

                        created_at:
                            now,

                        updated_at:
                            now,
                    },
                );

            await queryRunner.manager.save(
                client,
            );


            // =====================================================
            // LINK USER TO CLIENT
            // =====================================================

            user.client_id =
                client.id;

            await queryRunner.manager.save(
                user,
            );


            // =====================================================
            // EMAIL
            // =====================================================

            const clientEmail =
                queryRunner.manager.create(
                    ClientEmail,
                    {
                        client_id:
                            client.id,

                        client_email:
                            dto.email,
                    },
                );

            await queryRunner.manager.save(
                clientEmail,
            );


            // =====================================================
            // PHONE + FAX
            // =====================================================

            if (
                dto.phone ||
                dto.fax
            ) {

                const clientPhone =
                    queryRunner.manager.create(
                        ClientPhone,
                        {
                            client,

                            phone_number:
                                dto.phone ||
                                undefined,

                            fax:
                                dto.fax ||
                                undefined,
                        },
                    );

                await queryRunner.manager.save(
                    clientPhone,
                );
            }


            // =====================================================
            // ADDRESS
            // =====================================================

            if (
                dto.region_id ||
                dto.sub_location ||
                dto.website ||
                dto.location_notes ||
                dto.extra_communication
            ) {

                const address =
                    queryRunner.manager.create(
                        ClientAddress,
                        {
                            client,

                            region_id:
                                dto.region_id ||
                                undefined,

                            sub_location:
                                dto.sub_location ||
                                undefined,

                            website:
                                dto.website ||
                                undefined,

                            location_notes:
                                dto.location_notes ||
                                undefined,

                            extra_communication:
                                dto.extra_communication ||
                                undefined,
                        },
                    );

                await queryRunner.manager.save(
                    address,
                );
            }


            // =====================================================
            // DESCRIPTION
            // =====================================================

            if (
                dto.description ||
                dto.website ||
                dto.attachment
            ) {

                const description =
                    queryRunner.manager.create(
                        ClientDescription,
                        {
                            client,

                            description:
                                dto.description ||
                                undefined,

                            website:
                                dto.website ||
                                undefined,

                            attachment:
                                dto.attachment ||
                                undefined,
                        },
                    );

                await queryRunner.manager.save(
                    description,
                );
            }


            // =====================================================
            // COMMIT
            // =====================================================

            await queryRunner.commitTransaction();


            // =====================================================
            // SEND LOGIN CREDENTIALS
            // =====================================================

            await this.sendEmployerCredentials(
                dto.email,
                dto.first_name,
                dto.last_name,
                username,
                temporaryPassword,
            );


            // =====================================================
            // RESPONSE
            // =====================================================

            return {

                success: true,

                message:
                    'Employer created successfully',

                data: {

                    user_id:
                        user.id,

                    client_id:
                        client.id,

                    username,

                    email:
                        dto.email,

                    company_name:
                        dto.name,

                    recruiter_id:
                        recruiterId,

                    verified: true,

                },

            };

        } catch (error) {

            await queryRunner.rollbackTransaction();

            if (
                error instanceof BadRequestException ||
                error instanceof NotFoundException
            ) {
                throw error;
            }

            console.error(
                'CREATE EMPLOYER ERROR:',
                error,
            );

            throw new InternalServerErrorException(
                'Failed to create employer',
            );

        } finally {

            await queryRunner.release();

        }
    }

    // =========================================================
    // UPDATE EMPLOYER
    // =========================================================

    async updateEmployer(
        recruiterId: number,
        clientId: number,
        dto: UpdateRecruiterEmployerDto,
        file?: Express.Multer.File,
    ) {
        try {
            const client = await this.clientsRepository.findOne({
                where: {
                    id: clientId,
                    recruiter_id: recruiterId,
                },
            });

            if (!client) {
                throw new NotFoundException(
                    'Employer not found or you do not have access',
                );
            }

            // UPDATE COMPANY INFORMATION
            if (dto.name !== undefined) {
                client.client_name = dto.name;
            }

            if (dto.first_name !== undefined) {
                client.first_name = dto.first_name;
            }

            if (dto.middle_name !== undefined) {
                client.middle_name = dto.middle_name;
            }

            if (dto.last_name !== undefined) {
                client.last_name = dto.last_name;
            }

            if (dto.client_type !== undefined) {
                client.client_type = dto.client_type;
            }

            if (dto.additional_info !== undefined) {
                client.additional_info = dto.additional_info;
            }

            if (dto.tin !== undefined) {
                client.tin = dto.tin;
            }

            if (dto.business !== undefined) {
                client.business = dto.business;
            }

            const typeId = dto.type_id ?? dto.type;

            if (typeId !== undefined) {
                client.type_id = typeId;
            }

            if (dto.industry_id !== undefined) {
                client.industry_id = dto.industry_id;
            }

            if (dto.company_size_id !== undefined) {
                client.company_size_id = dto.company_size_id;
            }

            if (dto.country_id !== undefined) {
                client.country_id = dto.country_id;
            }

            if (dto.founded_year !== undefined) {
                client.founded_year = dto.founded_year
                    ? new Date(dto.founded_year)
                    : null;
            }

            // UPDATE LOGO IF NEW FILE UPLOADED
            if (file) {
                client.logo = `uploads/company/descriptions/${file.filename}`;
            }

            client.updator_id = recruiterId;
            client.updated_at = new Date();

            const updated = await this.clientsRepository.save(client);

            return {
                success: true,
                message: 'Employer updated successfully',
                data: {
                    id: updated.id,
                    name: updated.client_name,
                    logo: updated.logo,
                    recruiter_id: updated.recruiter_id,
                },
            };
        } catch (error) {
            if (
                error instanceof NotFoundException ||
                error instanceof ForbiddenException
            ) {
                throw error;
            }

            console.error('UPDATE EMPLOYER ERROR:', error);

            throw new InternalServerErrorException({
                success: false,
                message: 'Failed to update employer',
                error: error.message,
            });
        }
    }

    // =========================================================
    // GENERATE USERNAME
    // =========================================================

    private async generateUniqueUsername(
        companyName: string,
        manager: any,
    ): Promise<string> {

        let baseUsername = companyName
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '')
            .substring(0, 25);

        if (!baseUsername) {
            baseUsername = 'employer';
        }

        let username = baseUsername;

        let counter = 1;

        while (true) {

            const existing =
                await manager.findOne(
                    Users,
                    {
                        where: {
                            username,
                        },
                    },
                );

            if (!existing) {
                return username;
            }

            username =
                `${baseUsername}${counter}`;

            counter++;

        }

    }


    // =========================================================
    // TEMPORARY PASSWORD
    // =========================================================

    private generateTemporaryPassword(
        length = 12,
    ): string {

        const characters =
            'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789@#$';

        let password = '';

        for (let i = 0; i < length; i++) {

            password +=
                characters.charAt(
                    Math.floor(
                        Math.random() *
                        characters.length,
                    ),
                );

        }

        return password;

    }


    // =========================================================
    // SEND CREDENTIALS
    // =========================================================

    private async sendEmployerCredentials(
        email: string,
        firstName: string,
        lastName: string,
        username: string,
        password: string,
    ) {

        const loginUrl =
            this.configService.get<string>(
                'FRONTEND_URL',
            ) || 'https://ekazi.co.tz';


        await this.mailService.sendMail({

            from:
                `"eKazi" <${this.configService.get(
                    'MAIL_FROM_ADDRESS',
                )}>`,

            to: email,

            subject:
                'Your eKazi Employer Account',

            html: `

        <div style="font-family: Arial, sans-serif;">

          <h2>Welcome to eKazi</h2>

          <p>
            Dear
            <strong>
              ${firstName} ${lastName}
            </strong>,
          </p>

          <p>
            Your employer account has been
            successfully created by the eKazi
            recruitment team.
          </p>

          <h3>
            Your Login Credentials
          </h3>

          <table>

            <tr>
              <td><strong>Username:</strong></td>
              <td>${username}</td>
            </tr>

            <tr>
              <td><strong>Password:</strong></td>
              <td>${password}</td>
            </tr>

          </table>

          <br>

          <a
            href="${loginUrl}/login"
            style="
              background:#007bff;
              color:white;
              padding:10px 20px;
              text-decoration:none;
              border-radius:5px;
            "
          >
            Login to eKazi
          </a>

          <p>
            Please change your password after
            your first login.
          </p>

          <p>
            Regards,<br>
            <strong>eKazi Team</strong>
          </p>

        </div>

      `,

        });

    }


    // =========================================================
    // GET MY EMPLOYERS
    // =========================================================

    async getMyEmployers(
        recruiterId: number,
        page = 1,
        limit = 20,
        search = '',
    ) {

        page = Math.max(
            1,
            Number(page) || 1,
        );

        limit = Math.min(
            100,
            Math.max(
                1,
                Number(limit) || 20,
            ),
        );

        const skip =
            (page - 1) * limit;


        const query =
            this.clientsRepository
                .createQueryBuilder('client')

                .leftJoin(
                    Users,
                    'user',
                    'user.client_id = client.id',
                )

                .where(
                    'client.recruiter_id = :recruiterId',
                    {
                        recruiterId,
                    },
                );


        // =====================================================
        // SEARCH
        // =====================================================

        if (search?.trim()) {

            query.andWhere(
                `
        (
          client.client_name LIKE :search
          OR client.first_name LIKE :search
          OR client.middle_name LIKE :search
          OR client.last_name LIKE :search
          OR user.username LIKE :search
          OR user.email LIKE :search
        )
        `,
                {
                    search:
                        `%${search.trim()}%`,
                },
            );

        }


        const [
            employers,
            total,
        ] = await query

            .select([

                'client.id',
                'client.client_name',
                'client.first_name',
                'client.middle_name',
                'client.last_name',
                'client.client_type',
                'client.recruiter_id',
                'client.created_at',
                'user.id',
                'user.username',
                'user.email',
                'user.verified',
                'user.hide',

            ])

            .orderBy(
                'client.id',
                'DESC',
            )
            .skip(skip)
            .take(limit)
            .getManyAndCount();


        return {

            success: true,
            message:
                'Employers retrieved successfully',
            data: employers,
            page,
            limit,
            total,
            totalPages:
                Math.ceil(
                    total / limit,
                ),


        };

    }


    // =========================================================
    // GET SINGLE EMPLOYER
    // =========================================================

    async getMyEmployer(
        recruiterId: number,
        clientId: number,
    ) {
        try {

            const client = await this.clientsRepository.findOne({
                where: {
                    id: clientId,
                    recruiter_id: recruiterId,
                },

                relations: [
                    'addresses',
                    'addresses.region',
                    'addresses.region.country',

                    'emails',
                    'phones',

                    'industry',
                    'country',

                    'descriptions',

                    'type',
                    'companySize',
                ],
            });


            // =====================================================
            // CHECK EMPLOYER
            // =====================================================

            if (!client) {
                throw new NotFoundException(
                    'Employer not found or you do not have access to this employer',
                );
            }

            // =====================================================
            // GET DASHBOARD STATISTICS
            // =====================================================

            const statistics =
                await this.getEmployerDashboardStats(client.id);


            // =====================================================
            // RETURN COMPANY PROFILE
            // =====================================================

            return {
                success: true,

                message: 'Successfully retrieved employer profile',

                data: {

                    // =============================================
                    // BASIC COMPANY INFORMATION
                    // =============================================

                    id: client.id,

                    featured: client.featured,

                    is_verified: client.is_verified,

                    name: client.client_name,

                    tin: client.tin,

                    business: client.business,
                    first_name: client.first_name,

                    middle_name: client.middle_name,

                    last_name: client.last_name,


                    // =============================================
                    // INDUSTRY
                    // =============================================

                    industry: {
                        id: client.industry?.id ?? null,

                        name:
                            client.industry?.industry_name ?? null,
                    },


                    // =============================================
                    // COMPANY TYPE
                    // =============================================

                    type: {
                        id: client.type?.id ?? null,

                        type:
                            client.type?.type_name ?? null,
                    },


                    // =============================================
                    // COMPANY SIZE
                    // =============================================

                    company_size: {

                        id:
                            client.companySize?.id ?? null,

                        name:
                            client.companySize?.name ?? null,

                    },


                    // =============================================
                    // DESCRIPTION
                    // =============================================

                    description:
                        client.descriptions?.[0]
                            ? {

                                id:
                                    client.descriptions[0].id,

                                text:
                                    client.descriptions[0].description,

                                website:
                                    client.descriptions[0].website,

                                attachment:
                                    client.descriptions[0].attachment,

                            }
                            : null,


                    // =============================================
                    // FOUNDED YEAR
                    // =============================================

                    founded_year:
                        client.founded_year,


                    // =============================================
                    // LOGO
                    // =============================================

                    logo:
                        client.logo
                            ? client.logo
                            : null,


                    // =============================================
                    // COMPANY EMAIL
                    // =============================================

                    email:
                        client.emails?.[0]?.client_email
                        ?? null,


                    // =============================================
                    // COMPANY PHONE
                    // =============================================

                    phone:
                        client.phones?.[0]?.phone_number
                        ?? null,


                    // =============================================
                    // FAX
                    // =============================================

                    fax:
                        client.phones?.[0]?.fax
                        ?? null,


                    // =============================================
                    // COUNTRY
                    // =============================================

                    country: {

                        id:
                            client.country?.id
                            ?? null,

                        name:
                            client.country?.name
                            ?? null,

                    },


                    // =============================================
                    // ADDRESS
                    // =============================================

                    address: {

                        region_id:
                            client.addresses?.[0]?.region_id
                            ?? null,

                        region_name:
                            client.addresses?.[0]?.region?.region_name
                            ?? null,

                        sub_location:
                            client.addresses?.[0]?.sub_location
                            ?? null,

                        website:
                            client.addresses?.[0]?.website
                            ?? null,

                        location_notes:
                            client.addresses?.[0]?.location_notes
                            ?? null,

                        extra_communication:
                            client.addresses?.[0]
                                ?.extra_communication
                            ?? null,

                    },


                    // =============================================
                    // RECRUITER INFORMATION
                    // =============================================

                    recruiter_id:
                        client.recruiter_id,

                    // =============================================
                    // DASHBOARD STATISTICS
                    // =============================================

                    statistics: {

                        total_jobs:
                            statistics.totalJobs,

                        active_jobs:
                            statistics.activeJobs,

                        expired_jobs:
                            statistics.expiredJobs,

                        total_applications:
                            statistics.totalApplications,

                        total_job_views:
                            statistics.totalJobViews,

                        pipeline:
                            statistics.pipeline,
                    },

                },
            };

        } catch (error) {

            // Don't convert your own 404 into 500
            if (error instanceof NotFoundException) {
                throw error;
            }

            throw new InternalServerErrorException({
                success: false,
                message: 'Failed to fetch employer profile',
                error: error.message,
            });

        }
    }


    // =========================================================
    // DELETE / REMOVE EMPLOYER FROM RECRUITER
    // =========================================================

    async removeEmployer(
        recruiterId: number,
        clientId: number,
    ) {

        const employer =
            await this.clientsRepository.findOne({
                where: {
                    id: clientId,
                    recruiter_id: recruiterId,
                },
            });

        if (!employer) {

            throw new NotFoundException(
                'Employer not found or you do not have access',
            );

        }
        await this.clientsRepository.save(
            employer,
        );

        return {

            success: true,

            message:
                'Employer removed from recruiter',

        };

    }

    private async getEmployerDashboardStats(clientId: number) {
        // ==========================================
        // 1. TOTAL JOBS
        // ==========================================

        const totalJobs = await this.jobsRepository
            .createQueryBuilder('job')
            .where('job.client_id = :clientId', { clientId })
            .getCount();

        // ==========================================
        // 2. ACTIVE JOBS
        // ==========================================

        const activeJobs = await this.jobsRepository
            .createQueryBuilder('job')
            .where('job.client_id = :clientId', { clientId })
            .andWhere('job.dead_line >= CURDATE()')
            .getCount();

        // ==========================================
        // 3. EXPIRED JOBS
        // ==========================================

        const expiredJobs = await this.jobsRepository
            .createQueryBuilder('job')
            .where('job.client_id = :clientId', { clientId })
            .andWhere('job.dead_line < CURDATE()')
            .getCount();

        // ==========================================
        // 4. TOTAL APPLICATIONS
        // ==========================================

        const totalApplicationsResult =
            await this.jobsRepository
                .createQueryBuilder('job')
                .leftJoin(
                    'job.applications',
                    'applications',
                )
                .where('job.client_id = :clientId', {
                    clientId,
                })
                .select(
                    'COUNT(applications.id)',
                    'count',
                )
                .getRawOne();

        const totalApplications = Number(
            totalApplicationsResult?.count || 0,
        );

        // ==========================================
        // 5. TOTAL JOB VIEWS
        // ==========================================

        const totalViewsResult =
            await this.jobsRepository
                .createQueryBuilder('job')
                .leftJoin(
                    'job.jobStatistics',
                    'stats',
                )
                .where('job.client_id = :clientId', {
                    clientId,
                })
                .select(
                    'COALESCE(SUM(stats.job_views), 0)',
                    'views',
                )
                .getRawOne();

        const totalJobViews = Number(
            totalViewsResult?.views || 0,
        );

        // ==========================================
        // 6. APPLICATION PIPELINE
        // ==========================================

        const pipeline =
            await this.applicantApplicationRepository
                .createQueryBuilder('app')
                .leftJoin('app.stage', 'stage')
                .leftJoin('app.job', 'job')
                .select(
                    'app.stage_id',
                    'stage_id',
                )
                .addSelect(
                    'stage.stage_name',
                    'stage_name',
                )
                .addSelect(
                    'COUNT(app.id)',
                    'total',
                )
                .where(
                    'job.client_id = :clientId',
                    { clientId },
                )
                .andWhere(
                    '(app.hide IS NULL OR app.hide != 1)',
                )
                .groupBy('app.stage_id')
                .addGroupBy('stage.stage_name')
                .getRawMany();

        return {
            totalJobs,
            activeJobs,
            expiredJobs,
            totalApplications,
            totalJobViews,
            pipeline,
        };
    }

}