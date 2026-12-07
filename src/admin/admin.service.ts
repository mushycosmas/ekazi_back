import {
    Injectable,
    NotFoundException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';

import {
    Repository,
    DataSource,
} from 'typeorm';


import { Users } from 'src/entities/users.entity';
import { Applicants } from 'src/entities/applicants/applicants.entity';
import { Jobs } from 'src/jobs/entities/job.entity';
import { Notification } from 'src/client/entities/notifications.entity';
import { Clients } from 'src/client/clients.entity';
import { JobStage } from 'src/jobs/entities/job-stage.entity';
import { ApplicantApplication } from 'src/entities/applicants/applicant-applicantions.entity';
import { NonUserApplication } from 'src/entities/applicants/non-user-application.entity';

@Injectable()
export class AdminService {

    constructor(
        @InjectRepository(JobStage)
        private readonly jobStageRepository:
            Repository<JobStage>,
        @InjectRepository(Users)
        private readonly userRepository:
            Repository<Users>,

        @InjectRepository(Applicants)
        private readonly applicantRepository:
            Repository<Applicants>,

        @InjectRepository(Jobs)
        private readonly jobRepository:
            Repository<Jobs>,
        @InjectRepository(ApplicantApplication)
        private readonly applicationRepository: Repository<ApplicantApplication>,

        @InjectRepository(NonUserApplication)
        private readonly nonUserApplicationRepository: Repository<NonUserApplication>,

        @InjectRepository(Clients)
        private readonly clientRepository: Repository<Clients>,


        private readonly dataSource:

            DataSource,

    ) { }


    // ============================================================
    // DASHBOARD
    // ============================================================

    async dashboard() {

        const currentYear =
            new Date().getFullYear();




        // ========================================================
        // JOBS CREATED BY MONTH
        // ========================================================

        const jobsByMonth =
            await this.jobRepository
                .createQueryBuilder('job')
                .select(
                    "DATE_FORMAT(job.created_at, '%b-%Y')",
                    'period',
                )
                .addSelect(
                    'COUNT(job.id)',
                    'count',
                )
                .where('job.hide = :hide', {
                    hide: 0,
                })
                .andWhere(
                    'YEAR(job.created_at) = :year',
                    {
                        year: currentYear,
                    },
                )
                .groupBy(
                    "DATE_FORMAT(job.created_at, '%b-%Y')",
                )
                .orderBy(
                    'MIN(job.created_at)',
                    'ASC',
                )
                .getRawMany();



        // ========================================================
        // JOBS BY STAGE
        // ========================================================



        const jobsByStage =
            await this.jobStageRepository
                .createQueryBuilder('jobStage')

                .leftJoin(
                    'jobStage.stage',
                    'stage',
                )

                .leftJoin(
                    'jobStage.job',
                    'job',
                )

                .select(
                    'stage.id',
                    'stage_id',
                )

                .addSelect(
                    'stage.stage_name',
                    'stage_name',
                )

                .addSelect(
                    'COUNT(DISTINCT job.id)',
                    'count',
                )

                .where(
                    'job.hide = :hide',
                    {
                        hide: false,
                    },
                )

                .andWhere(
                    'YEAR(job.created_at) = :year',
                    {
                        year: currentYear,
                    },
                )

                .groupBy(
                    'stage.id',
                )

                .addGroupBy(
                    'stage.stage_name',
                )

                .orderBy(
                    'stage.id',
                    'ASC',
                )

                .getRawMany();



        // ========================================================
        // APPLICANT PROFILE COMPLETION
        // ========================================================

        // ========================================================
        // APPLICANT PROFILE COMPLETION BY PERCENTAGE RANGE
        // ========================================================

        const applicants = await this.applicantRepository
            .createQueryBuilder('applicant')

            .loadRelationCountAndMap(
                'applicant.phoneCount',
                'applicant.applicant_phones',
            )
            .loadRelationCountAndMap(
                'applicant.addressCount',
                'applicant.applicant_addresses',
            )
            .loadRelationCountAndMap(
                'applicant.educationCount',
                'applicant.applicant_education',
            )
            .loadRelationCountAndMap(
                'applicant.positionCount',
                'applicant.positions',
            )
            .loadRelationCountAndMap(
                'applicant.toolsCount',
                'applicant.applicant_tools',
            )
            .loadRelationCountAndMap(
                'applicant.softwareCount',
                'applicant.applicant_software',
            )
            .loadRelationCountAndMap(
                'applicant.knowledgeCount',
                'applicant.applicant_knowledge',
            )
            .loadRelationCountAndMap(
                'applicant.languageCount',
                'applicant.applicant_languages',
            )
            .loadRelationCountAndMap(
                'applicant.trainingCount',
                'applicant.applicant_trainings',
            )
            .loadRelationCountAndMap(
                'applicant.cultureCount',
                'applicant.applicant_cultures',
            )
            .loadRelationCountAndMap(
                'applicant.proficiencyCount',
                'applicant.applicant_proficiencies',
            )
            .loadRelationCountAndMap(
                'applicant.refereeCount',
                'applicant.referees',
            )
            .loadRelationCountAndMap(
                'applicant.careerCount',
                'applicant.applicant_career',
            )
            .loadRelationCountAndMap(
                'applicant.objectiveCount',
                'applicant.applicant_objectives',
            )

            .where(
                'YEAR(applicant.created_at) = :year',
                { year: currentYear },
            )
            .getMany();


        // ========================================================
        // GROUP APPLICANTS BY MONTH AND PROFILE COMPLETION RANGE
        // ========================================================

        const profileGroups = new Map<string, any>();

        for (const applicant of applicants) {

            const completion =
                this.calculateProfileCompletion(applicant);

            const percentage = completion.total_percentage;

            const createdAt = new Date(applicant.created_at);

            const monthNumber = createdAt.getMonth() + 1;

            const period = createdAt.toLocaleString('en-US', {
                month: 'short',
                year: 'numeric',
            });

            const key = `${currentYear}-${monthNumber}`;

            if (!profileGroups.has(key)) {
                profileGroups.set(key, {
                    period,
                    month_number: monthNumber,
                    count: 0,
                    complete: 0,
                    uncomplete: 0,

                    ranges: {
                        '0-20': 0,
                        '21-40': 0,
                        '41-60': 0,
                        '61-80': 0,
                        '81-99': 0,
                    },
                });
            }

            const group = profileGroups.get(key);

            group.count++;

            if (percentage >= 100) {
                group.complete++;
            } else {
                group.uncomplete++;

                if (percentage <= 20) {
                    group.ranges['0-20']++;
                } else if (percentage <= 40) {
                    group.ranges['21-40']++;
                } else if (percentage <= 60) {
                    group.ranges['41-60']++;
                } else if (percentage <= 80) {
                    group.ranges['61-80']++;
                } else {
                    group.ranges['81-99']++;
                }
            }
        }

        const applicantProfile = Array
            .from(profileGroups.values())
            .sort(
                (a, b) => a.month_number - b.month_number,
            );

        const applicantProfile2 =
            await this.applicantRepository
                .createQueryBuilder('applicant')
                .select(
                    "DATE_FORMAT(applicant.created_at, '%b-%Y')",
                    'period',
                )
                .addSelect(
                    'MONTH(applicant.created_at)',
                    'month_number',
                )
                .addSelect(
                    'COUNT(applicant.id)',
                    'count',
                )
                .addSelect(
                    `SUM(
                CASE
                    WHEN applicant.status_profile = 1
                    THEN 1
                    ELSE 0
                END
            )`,
                    'complete',
                )
                .addSelect(
                    `SUM(
                CASE
                    WHEN applicant.status_profile = 0
                    THEN 1
                    ELSE 0
                END
            )`,
                    'uncomplete',
                )
                .where(
                    'YEAR(applicant.created_at) = :year',
                    {
                        year: currentYear,
                    },
                )
                .groupBy(
                    "DATE_FORMAT(applicant.created_at, '%b-%Y')",
                )
                .addGroupBy(
                    'MONTH(applicant.created_at)',
                )
                .orderBy(
                    'MONTH(applicant.created_at)',
                    'ASC',
                )
                .getRawMany();





        // ========================================================
        // EMPLOYERS
        // ========================================================

        const employerCount =
            await this.userRepository
                .createQueryBuilder('user')
                .where(
                    'user.role_id = :role',
                    {
                        role: 9,
                    },
                )
                .andWhere(
                    'user.last_activity_at IS NOT NULL',
                )
                .getCount();


        // ========================================================
        // CANDIDATES
        // ========================================================

        const candidateCount =
            await this.userRepository
                .createQueryBuilder('user')
                .where(
                    'user.role_id = :role',
                    {
                        role: 12,
                    },
                )
                .andWhere(
                    'user.last_activity_at IS NOT NULL',
                )
                .getCount();


        // ========================================================
        // FREELANCERS
        // ========================================================

        const freelancerCount =
            await this.userRepository
                .createQueryBuilder('user')
                .where(
                    'user.role_id = :role',
                    {
                        role: 0,
                    },
                )
                .andWhere(
                    'user.last_activity_at IS NOT NULL',
                )
                .getCount();


        // ========================================================
        // VERIFIED EMPLOYERS
        // ========================================================

        const verifiedEmployerCount =
            await this.userRepository.count({
                where: {
                    role_id: 9,
                    verified: true,
                },
            });


        // ========================================================
        // NON VERIFIED EMPLOYERS
        // ========================================================

        const nonVerifiedEmployerCount =
            await this.userRepository.count({
                where: {
                    role_id: 9,
                    verified: false,
                },
            });


        // ========================================================
        // VERIFIED JOB SEEKERS
        // ========================================================

        const verifiedJobSeekerCount =
            await this.userRepository.count({
                where: {
                    role_id: 12,
                    verified: true,
                },
            });


        // ========================================================
        // NON VERIFIED JOB SEEKERS
        // ========================================================

        const nonVerifiedJobSeekerCount =
            await this.userRepository.count({
                where: {
                    role_id: 12,
                    verified: false,
                },
            });


        // ========================================================
        // ADMINS
        // ========================================================

        const adminCount =
            await this.userRepository.count({
                where: {
                    role_id: 2,
                },
            });

        // ========================================================
        // TOTAL JOBS
        // ========================================================

        const totalJobs = await this.jobRepository
            .createQueryBuilder('job')
            .where('job.hide = :hide', {
                hide: 0,
            })
            .getCount();


        // ========================================================
        // TOTAL APPLICANT APPLICATIONS
        // ========================================================

        const totalApplications =
            await this.applicationRepository.count();


        // ========================================================
        // TOTAL NON-USER APPLICATIONS
        // ========================================================

        const totalNonUserApplications =
            await this.nonUserApplicationRepository.count();

        // ========================================================
        // TOTAL EMPLOYER
        // ========================================================

        const employerClientCount =
            await this.clientRepository.count({
                where: {
                    client_type: 'employer',
                },
            });


        // ========================================================
        // TOTAL RECRUITER
        // ========================================================
        const recruiterCount =
            await this.clientRepository.count({
                where: {
                    client_type: 'recruiter',
                },
            });

        // ========================================================
        // USER DISTRIBUTION FOR PIE CHART
        // ========================================================

        const userDistribution = [
            {
                name: 'Freelancers',
                value: freelancerCount,
            },
            {
                name: 'Administrators',
                value: adminCount,
            },
            {
                name: 'Recruiters',
                value: recruiterCount,
            },
            {
                name: 'Employers',
                value: employerClientCount,
            },
            {
                name: 'Job Seekers',
                value: candidateCount,
            },
        ];

        // ========================================================
        // RESPONSE
        // ========================================================

        return {

            success: true,

            message:
                'Admin dashboard retrieved successfully',

            data: {

                jobsByMonth,
                jobsByStage,
                applicantProfile,
                userDistribution,
                statistics: {
                    totalJobs,

                    totalApplications,
                    totalNonUserApplications,
                    employerCount,

                    employerClientCount,
                    recruiterCount,

                    candidateCount,

                    freelancerCount,

                    verifiedEmployerCount,

                    nonVerifiedEmployerCount,

                    verifiedJobSeekerCount,

                    nonVerifiedJobSeekerCount,

                    adminCount,

                },

            },

        };
    }
    private calculateProfileCompletion(applicant: any) {

        const sections = {
            basic_information: 0,   // 15%
            contact_information: 0, // 10%
            career_summary: 0,      // 5%
            objective: 0,            // 5%
            education: 0,            // 15%
            experience: 0,           // 15%
            tools: 0,                // 5%
            software: 0,             // 5%
            knowledge: 0,            // 5%
            languages: 0,            // 5%
            culture: 0,              // 5%
            proficiency: 0,          // 3%
            training: 0,             // 2%
            referees: 0,             // 5%
        };


        // Basic Information 15% for check jobs application
        if (
            applicant.first_name &&
            applicant.last_name &&
            applicant.gender_id &&
            applicant.dob
            // applicant.picture &&
            // applicant.nationality_id
        ) {
            sections.basic_information = 15;
        }


        // Contact Information 10%
        if (
            applicant.phoneCount > 0 &&
            applicant.addressCount > 0
        ) {
            sections.contact_information = 10;
        }


        // Career Summary 5%
        if (applicant.careerCount > 0) {
            sections.career_summary = 5;
        }


        // Objective 5%
        if (applicant.objectiveCount > 0) {
            sections.objective = 5;
        }


        // Education 15%
        if (applicant.educationCount > 0) {
            sections.education = 15;
        }


        // Experience 15%
        if (applicant.positionCount > 0) {
            sections.experience = 15;
        }


        // Tools 5%
        if (applicant.toolsCount > 0) {
            sections.tools = 5;
        }


        // Software 5%
        if (applicant.softwareCount > 0) {
            sections.software = 5;
        }
        // Knowledge 5%
        if (applicant.knowledgeCount > 0) {
            sections.knowledge = 5;
        }
        // Languages 5%
        if (applicant.languageCount > 0) {
            sections.languages = 5;
        }
        // Culture 5%
        if (applicant.cultureCount > 0) {
            sections.culture = 5;
        }
        // Proficiency 5%
        if (applicant.proficiencyCount > 0) {
            sections.proficiency = 3;
        }
        // Training 2%
        if (applicant.trainingCount > 0) {
            sections.training = 2;
        }
        // Referees 3%
        if (applicant.refereeCount > 0) {
            sections.referees = 5;
        }
        const total_percentage = Object.values(sections)
            .reduce((sum, value) => sum + value, 0);


        return {
            total_percentage,
            sections,
        };
    }
}