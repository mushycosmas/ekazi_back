import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Clients } from 'src/client/clients.entity';
import { ApplicantApplication } from 'src/entities/applicants/applicant-applicantions.entity';
import { ApplicantListing } from 'src/entities/applicants/applicant-listings.entity';
import { ApplicantPositions } from 'src/entities/applicants/applicant-positions.entity';
import { Applicants } from 'src/entities/applicants/applicants.entity';
import { Users } from 'src/entities/users.entity';
import { Repository, DataSource } from 'typeorm';
import { ApplicantViews } from 'src/entities/applicants/applicant-views.entity';
import { ApplicantRate } from 'src/entities/applicants/applicant-rate.entity';
import { ApplicantProfilePrivacy } from 'src/entities/applicants/applicant-profile-privacy.entity';
import { ApplicantFeaturedView } from 'src/entities/applicants/applicant-featured-view.entity';
import { Jobs } from 'src/jobs/entities/job.entity';


@Injectable()
export class ApplicantService {
  constructor(
    @InjectRepository(Applicants)
    private readonly applicantsRepo: Repository<Applicants>,
    private readonly dataSource: DataSource,


    @InjectRepository(ApplicantPositions)
    private readonly applicantPositionsRepo: Repository<ApplicantPositions>,
    @InjectRepository(ApplicantApplication)
    private readonly applicantApplicationRepository: Repository<ApplicantApplication>,
    @InjectRepository(ApplicantListing)
    private readonly applicantListingRepository: Repository<ApplicantListing>,
    @InjectRepository(Users)
    private readonly usersRepository: Repository<Users>,
    @InjectRepository(Clients)
    private readonly clientRepository: Repository<Clients>,

    @InjectRepository(ApplicantApplication)
    private readonly applicationRepository: Repository<ApplicantApplication>,
  ) { }

  // Helper function to format position name (like ucwords in PHP)
  private formatPositionName(positionName: string): string | null {
    if (!positionName) return null;
    return positionName.toLowerCase().replace(/\b\w/g, char => char.toUpperCase());
  }

  // Method to get current position (matching PHP logic)
  private async getCurrentPosition(applicantId: number): Promise<string | null> {
    const now = new Date();

    const currentPosition = await this.applicantPositionsRepo
      .createQueryBuilder('pos')
      .leftJoinAndSelect('pos.position', 'position')
      .where('pos.applicant_id = :applicantId', { applicantId })
      .andWhere(
        '(pos.end_date IS NULL OR pos.end_date >= :now)',
        { now }
      )
      .orderBy(
        'CASE WHEN pos.end_date IS NULL THEN 0 ELSE 1 END',
        'ASC'
      )
      .addOrderBy(
        'CASE WHEN pos.start_date IS NULL THEN 1 ELSE 0 END',
        'ASC'
      )
      .addOrderBy('pos.start_date', 'DESC')
      .addOrderBy('pos.end_date', 'DESC')
      .getOne();

    if (currentPosition?.position?.position_name) {
      return this.formatPositionName(currentPosition.position.position_name);
    }
    return null;
  }

  // Date formatter helper
  private formatDate(dateValue: any): string | null {
    if (!dateValue) return null;

    try {
      if (dateValue instanceof Date) {
        const year = dateValue.getFullYear();
        const month = String(dateValue.getMonth() + 1).padStart(2, '0');
        const day = String(dateValue.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
      }

      const date = new Date(dateValue);
      if (isNaN(date.getTime())) return null;

      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    } catch {
      return null;
    }
  }

  async getApplicantsByClientId(
    clientId: number,
    page = 1,
    limit = 20,
    search?: string,
  ) {
    page = Math.max(1, Number(page) || 1);
    limit = Math.min(100, Math.max(1, Number(limit) || 20));

    const qb = this.applicantsRepo
      .createQueryBuilder('applicant')
      .leftJoin('applicant.user', 'user')
      .leftJoin(
        'applicant.featuredPlanSubscriptions',
        'featuredSubscriptions',
      )
      .select([
        'applicant.id',
        'applicant.user_id',
        'applicant.first_name',
        'applicant.middle_name',
        'applicant.last_name',
        'applicant.picture',
        'applicant.background_picture',
        'applicant.created_at',
        'user.id',
        'user.email',
        'user.username',
        'user.created_at',
        'featuredSubscriptions.id',
        'featuredSubscriptions.verify',
      ])
      .where(
        `
            EXISTS (
                SELECT 1
                FROM applicant_applications aa
                INNER JOIN jobs j ON j.id = aa.job_id
                WHERE aa.applicant_id = applicant.id
                  AND aa.hide = 0
                  AND j.client_id = :clientId
            )
            OR
            EXISTS (
                SELECT 1
                FROM applicant_listings al
                INNER JOIN jobs j2 ON j2.id = al.job_id
                WHERE al.applicant_id = applicant.id
                  AND al.hide = 0
                  AND j2.client_id = :clientId
            )
            `,
        { clientId },
      )
      .distinct(true);

    if (search?.trim()) {
      qb.andWhere(
        `(
                applicant.first_name LIKE :search
                OR applicant.middle_name LIKE :search
                OR applicant.last_name LIKE :search
            )`,
        { search: `%${search.trim()}%` },
      );
    }

    qb.orderBy('applicant.created_at', 'DESC');

    const [applicants, total] = await qb
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    // Process only the current page
    const data = await Promise.all(
      applicants.map(async (applicant) => {
        const [
          applicant_position,
          profileCompletion,
        ] = await Promise.all([
          this.getJobSeekerApplicantPosition(applicant.id),
          this.getApplicantProfileCompletion(applicant.id),
        ]);

        return {
          ...applicant,
          user: applicant.user
            ? {
              id: applicant.user.id,
              email: applicant.user.email,
              username: applicant.user.username,
              created_at: applicant.user.created_at,
            }
            : null,
          applicant_position,
          profile_completion:
            profileCompletion.data.profile_completion,
        };
      }),
    );

    return {
      success: true,
      message: 'Employer applicants retrieved successfully',
      data,

      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),

    };
  }
  async getApplicant(applicantId: number) {
    // 1. Load applicant and related entities
    const applicant = await this.applicantsRepo
      .createQueryBuilder('applicant')
      .leftJoinAndSelect('applicant.user', 'user')
      .leftJoinAndSelect('applicant.marital', 'marital')
      .leftJoinAndSelect('applicant.gender', 'gender')
      .leftJoinAndSelect('applicant.applicant_career', 'career')
      .leftJoinAndSelect('applicant.applicant_tools', 'applicantTools')
      .leftJoinAndSelect('applicantTools.tools', 'tools')
      .leftJoinAndSelect('applicant.applicant_phones', 'phones')
      .leftJoinAndSelect('applicant.referees', 'referees')
      .leftJoinAndSelect('applicant.applicant_cultures', 'applicantCultures')
      .leftJoinAndSelect('applicantCultures.culture', 'culture')
      .leftJoinAndSelect('applicant.applicant_knowledge', 'applicantKnowledge')
      .leftJoinAndSelect('applicantKnowledge.knowledge', 'knowledge')

      // .leftJoinAndSelect('applicant.applicant_personalities', 'personality')
      .leftJoinAndSelect(
        'applicant.applicant_personalities',
        'applicantPersonality',
      )
      .leftJoinAndSelect(
        'applicantPersonality.personality',
        'personalityDetail',
      )
      .leftJoinAndSelect('applicant.applicant_software', 'applicantSoftware')
      .leftJoinAndSelect('applicantSoftware.software', 'software')
      .leftJoinAndSelect(
        'applicant.applicant_proficiencies',
        'applicant_proficiencies',
      )
      .leftJoinAndSelect('applicant_proficiencies.organization', 'organization')
      .leftJoinAndSelect('applicant_proficiencies.proficiency', 'proficiency')
      .leftJoinAndSelect('applicant.applicant_education', 'education')
      .leftJoinAndSelect('education.college', 'college')
      .leftJoinAndSelect('education.course', 'course')
      .leftJoinAndSelect('education.major', 'major')
      .leftJoinAndSelect('education.education_level', 'educationLevel')
      .leftJoinAndSelect('applicant.applicant_objectives', 'objective')
      .leftJoinAndSelect('applicant.applicant_addresses', 'address')
      .leftJoinAndSelect('address.region', 'addressRegion')
      .leftJoinAndSelect('addressRegion.country', 'addressCountry')
      .leftJoinAndSelect('applicant.applicant_trainings', 'training')
      .leftJoinAndSelect('applicant.applicant_languages', 'language')
      .leftJoinAndSelect('language.language', 'languageDetail')
      .leftJoinAndSelect('language.read', 'readLevel')
      .leftJoinAndSelect('language.write', 'writeLevel')
      .leftJoinAndSelect('language.speak', 'speakLevel')
      .leftJoinAndSelect('language.understand', 'understandLevel')
      .leftJoin(
        'applicant.featuredPlanSubscriptions',
        'featuredSubscription',
        'featuredSubscription.verify = :verify',
        { verify: 1 },
      )
      .addSelect(
        `CASE
      WHEN featuredSubscription.id IS NOT NULL THEN 1
      ELSE 0
    END`,
        'featured_status',
      )
      .where('applicant.id = :id', { id: applicantId })
      .getOne();

    if (!applicant) {
      return null;
    }
    const featuredSubscription =
      await this.applicantsRepo
        .createQueryBuilder('applicant')
        .innerJoin(
          'applicant.featuredPlanSubscriptions',
          'featuredSubscription',
          'featuredSubscription.verify = :verify',
          { verify: 1 },
        )
        .where('applicant.id = :id', {
          id: applicantId,
        })
        .select('featuredSubscription.id', 'id')
        .getRawOne();

    const featured_status = !!featuredSubscription;

    // 2. Load work experience and its related entities
    const positions = await this.applicantPositionsRepo
      .createQueryBuilder('pos')
      .leftJoinAndSelect('pos.position', 'position')
      .leftJoinAndSelect('pos.position_level', 'position_level')
      .leftJoinAndSelect('pos.industry', 'industry')
      .leftJoinAndSelect('pos.experience_type', 'experienceType')
      .leftJoinAndSelect('pos.region', 'region')
      .leftJoinAndSelect('region.country', 'country')
      .leftJoinAndSelect('pos.applicant_employer', 'employer')
      .leftJoinAndSelect('pos.start_salary', 'startSalary')
      .leftJoinAndSelect('pos.end_salary', 'endSalary')
      .where('pos.applicant_id = :id', { id: applicantId })
      .orderBy('pos.start_date', 'DESC')
      .getMany();

    // 3. Get current position
    const current_position = await this.getApplicantPosition(applicantId);

    // 4. Format the response
    const data = {
      // =============================================
      // BASIC INFORMATION
      // =============================================
      featured_status,
      applicant_profile: {
        id: applicant.id,
        user_id: applicant.user?.id ?? null,

        first_name: applicant.first_name,
        middle_name: applicant.middle_name,
        last_name: applicant.last_name,
        dob: this.formatDate(applicant.dob),

        nationality_id: applicant.nationality_id ?? null,
        picture: applicant.picture,
        background_picture: applicant.background_picture,
        email: applicant.user?.email ?? null,


        marital_status: applicant.marital
          ? {
            id: applicant.marital.id,
            name: applicant.marital.marital_status,
          }
          : null,

        gender: applicant.gender
          ? {
            id: applicant.gender.id,
            name: applicant.gender.gender_name,
          }
          : null,
      },

      // =============================================
      // CONTACT INFORMATION
      // =============================================

      phone: (applicant.applicant_phones || []).map((phone) => ({
        id: phone.id,
        applicant_id: phone.applicant_id,
        phone_number: phone.phone_number,
      })),

      address: (applicant.applicant_addresses || []).map((address) => ({
        id: address.id,
        applicant_id: address.applicant_id,

        sub_location: address.sub_location,
        postal: address.postal,

        region: address.region
          ? {
            id: address.region.id,
            name: address.region.region_name,

            country: address.region.country
              ? {
                id: address.region.country.id,
                name: address.region.country.name,
                citizenship: address.region.country.citizenship,
                country_code: address.region.country.country_code,
                alpha_code: address.region.country.alpha_code,
                currency: address.region.country.currency,
                creator_id: address.region.country.creator_id,
                updator_id: address.region.country.updator_id,
                created_at: address.region.country.created_at,
                updated_at: address.region.country.updated_at,
                hide: address.region.country.hide,
              }
              : null,
          }
          : null,
      })),

      // =============================================
      // CAREER OBJECTIVE AND SUMMARY
      // =============================================
      objective: applicant.applicant_objectives?.[0]?.objective ?? null,

      career_summary: applicant.applicant_career?.[0]?.career ?? null,

      current_position,

      // =============================================
      // WORK EXPERIENCE
      // =============================================
      experience: positions.map((pos) => ({
        id: pos.id,
        applicant_id: pos.applicant_id,

        position: pos.position
          ? {
            id: pos.position.id,
            name: pos.position.position_name,
          }
          : null,

        position_level: pos.position_level
          ? {
            id: pos.position_level.id,
            name: pos.position_level.position_name,
          }
          : null,

        experience_type: pos.experience_type
          ? {
            id: pos.experience_type.id,
            name: pos.experience_type.name,
          }
          : null,

        industry: pos.industry
          ? {
            id: pos.industry.id,
            name: pos.industry.industry_name,
          }
          : null,

        employer: pos.applicant_employer
          ? {
            id: pos.applicant_employer.id,
            name: pos.applicant_employer.employer_name,
          }
          : null,

        region: pos.region
          ? {
            id: pos.region.id,
            name: pos.region.region_name,
            country: pos.region.country
              ? {
                id: pos.region.country.id,
                name: pos.region.country.name,
              }
              : null,
          }
          : null,

        start_salary: pos.start_salary
          ? {
            id: pos.start_salary.id,
            name: String(pos.start_salary.low),
          }
          : null,

        end_salary: pos.end_salary
          ? {
            id: pos.end_salary.id,
            name: String(pos.end_salary.high),
          }
          : null,

        sub_location: pos.sub_location,
        responsibility: pos.responsibility,
        remark: pos.remark,
        start_date: this.formatDate(pos.start_date),
        end_date: this.formatDate(pos.end_date),
      })),

      // =============================================
      // EDUCATION
      // =============================================
      education: (applicant.applicant_education || []).map((edu) => ({
        id: edu.id,
        applicant_id: edu.applicant_id,

        college: edu.college
          ? {
            id: edu.college.id,
            name: edu.college.college_name,
            town: edu.college.town,
            registration: edu.college.reg,
          }
          : null,

        course: edu.course
          ? {
            id: edu.course.id,
            name: edu.course.course_name,
          }
          : null,

        major: edu.major
          ? {
            id: edu.major.id,
            name: edu.major.name,
          }
          : null,

        education_level: edu.education_level
          ? {
            id: edu.education_level.id,
            name: edu.education_level.education_level,
          }
          : null,

        attachment: edu.attachment,
        started: this.formatDate(edu.started),
        ended: this.formatDate(edu.ended),
      })),

      // =============================================
      // SKILLS
      // =============================================
      tools: (applicant.applicant_tools || [])
        .filter((item) => item.tools && item.tools.hide === 0)
        .map((item) => ({
          id: item.id,
          tool: {
            id: item.tools.id,
            name: item.tools.tool_name,
          },
        })),

      knowledge: (applicant.applicant_knowledge || [])
        .filter((item) => item.knowledge && !item.knowledge.hide)
        .map((item) => ({
          id: item.id,
          knowledge: {
            id: item.knowledge.id,
            name: item.knowledge.knowledge_name,
          },
        })),

      software: (applicant.applicant_software || [])
        .filter((item) => item.software && !item.software.hide)
        .map((item) => ({
          id: item.id,
          software: {
            id: item.software.id,
            name: item.software.software_name,
          },
        })),

      // =============================================
      // LANGUAGES
      // =============================================
      language: (applicant.applicant_languages || []).map((lang) => ({
        id: lang.id,

        language: lang.language
          ? {
            id: lang.language.id,
            name: lang.language.language_name,
          }
          : null,

        read: lang.read
          ? {
            id: lang.read.id,
            name: lang.read.read_ability,
          }
          : null,

        write: lang.write
          ? {
            id: lang.write.id,
            name: lang.write.write_ability,
          }
          : null,

        speak: lang.speak
          ? {
            id: lang.speak.id,
            name: lang.speak.speak_ability,
          }
          : null,

        understand: lang.understand
          ? {
            id: lang.understand.id,
            name: lang.understand.understand_ability,
          }
          : null,
      })),

      // =============================================
      // CULTURE
      // =============================================
      culture: (applicant.applicant_cultures || [])
        .filter((item) => item.culture)
        .map((item) => ({
          id: item.id,

          culture: {
            id: item.culture.id,
            name: item.culture.culture_name,
          },
        })),

      // =============================================
      // PERSONALITY
      // =============================================
      personality: (
        applicant.applicant_personalities || []
      )
        .filter((item) => item.personality)
        .map((item) => ({
          id: item.id,
          personality: {
            id: item.personality.id,
            name: item.personality.personality_name,
          },
        })),

      // =============================================
      // TRAINING
      // =============================================
      training: (applicant.applicant_trainings || [])
        .filter((item) => !item.hide)
        .map((item) => ({
          id: item.id,
          applicant_id: item.applicant_id,
          name: item.name,
          institution: item.institution,
          description: item.description,
          started: this.formatDate(item.started),
          ended: this.formatDate(item.ended),
          attachment: item.attachment,
        })),

      // =============================================
      // PROFICIENCY AND ORGANIZATION
      // =============================================
      proficiency: (applicant.applicant_proficiencies || []).map((item) => ({
        id: item.id,
        applicant_id: item.applicant_id,

        proficiency: item.proficiency
          ? {
            id: item.proficiency.id,
            name: item.proficiency.proficiency_name,
          }
          : null,

        organization: item.organization
          ? {
            id: item.organization.id,
            name: item.organization.organization_name,
          }
          : null,

        started: item.started,
        ended: item.ended,
        award: item.award,
        attachment: item.attachment,
      })),

      // =============================================
      // REFEREES
      // =============================================
      referees: (applicant.referees || []).map((item) => ({
        id: item.id,
        applicant_id: item.applicant_id,
        first_name: item.first_name,
        middle_name: item.middle_name,
        last_name: item.last_name,
        employer: item.employer,
        position: item.referee_position,
        email: item.email,
        phone: item.phone,
        type: item.type,
      })),
    };

    return {
      success: true,
      message: 'Applicant data retrieved successfully',
      data,
    };
  }
  async getJobseekers(
    page = 1,
    limit = 20,
    search?: string,
    position?: string,
    education_level_id?: number,
    industry_id?: number,
    position_level_id?: number,
    profile_completion?: number,
  ) {
    const qb = this.applicantsRepo
      .createQueryBuilder('applicant')

      .select([
        'applicant.id',
        'applicant.user_id',
        'applicant.first_name',
        'applicant.middle_name',
        'applicant.last_name',
        'applicant.picture',
        'applicant.background_picture',
        'applicant.created_at',

        // USER INFORMATION
        'user.id',
        'user.email',
        'user.username',
        'user.created_at',

        'featuredSubscriptions.id',
        'featuredSubscriptions.verify',
      ])

      // USER
      .leftJoin(
        'applicant.user',
        'user',
      )
      // Featured Subscription
      .leftJoin(
        'applicant.featuredPlanSubscriptions',
        'featuredSubscriptions',
      )

      // Education
      .leftJoin(
        'applicant.applicant_education',
        'education',
      )
      .leftJoin(
        'education.education_level',
        'educationLevel',
      )

      // Positions
      .leftJoin(
        'applicant.positions',
        'applicantPosition',
      )
      .leftJoin(
        'applicantPosition.position',
        'position',
      )

      // Profile completion counts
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
        'applicant.cultureCount',
        'applicant.applicant_cultures',
      )
      .loadRelationCountAndMap(
        'applicant.proficiencyCount',
        'applicant.applicant_proficiencies',
      )
      .loadRelationCountAndMap(
        'applicant.trainingCount',
        'applicant.applicant_trainings',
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

      // Base condition so optional filters can use andWhere()
      .where('1 = 1');

    // Search by applicant name
    if (search) {
      qb.andWhere(
        `
      (
        applicant.first_name LIKE :search
        OR applicant.middle_name LIKE :search
        OR applicant.last_name LIKE :search
      )
      `,
        {
          search: `%${search}%`,
        },
      );
    }

    // Filter by position
    if (position) {
      qb.andWhere(
        `
      EXISTS (
        SELECT 1
        FROM applicant_positions ap
        INNER JOIN positions p
          ON p.id = ap.position_id
        WHERE ap.applicant_id = applicant.id
        AND p.position_name LIKE :position
      )
      `,
        {
          position: `%${position}%`,
        },
      );
    }

    // Filter by education level
    if (education_level_id) {
      qb.andWhere(
        `
      EXISTS (
        SELECT 1
        FROM applicant_education ae
        WHERE ae.applicant_id = applicant.id
        AND ae.education_level_id = :educationLevelId
      )
      `,
        {
          educationLevelId: education_level_id,
        },
      );
    }

    // Filter by industry
    if (industry_id) {
      qb.andWhere(
        `
      EXISTS (
        SELECT 1
        FROM applicant_positions ap
        WHERE ap.applicant_id = applicant.id
        AND ap.industry_id = :industryId
      )
      `,
        {
          industryId: industry_id,
        },
      );
    }

    // Filter by position level
    if (position_level_id) {
      qb.andWhere(
        `
      EXISTS (
        SELECT 1
        FROM applicant_positions ap
        WHERE ap.applicant_id = applicant.id
        AND ap.position_level_id = :positionLevelId
      )
      `,
        {
          positionLevelId: position_level_id,
        },
      );
    }
    // filter by percentgae completion start 
    if (profile_completion !== undefined) {
      qb.andWhere(
        `
    (
      CASE
        WHEN
          applicant.first_name IS NOT NULL
          AND applicant.first_name != ''
          AND applicant.last_name IS NOT NULL
          AND applicant.last_name != ''
          AND applicant.gender_id IS NOT NULL
          AND applicant.dob IS NOT NULL
          AND applicant.picture IS NOT NULL
          AND applicant.picture != ''
          AND applicant.nationality_id IS NOT NULL
        THEN 15
        ELSE 0
      END

      +

      CASE
        WHEN
          EXISTS (
            SELECT 1
            FROM applicant_phones ap
            WHERE ap.applicant_id = applicant.id
          )
          AND EXISTS (
            SELECT 1
            FROM applicant_addresses aa
            WHERE aa.applicant_id = applicant.id
          )
        THEN 10
        ELSE 0
      END

      +

      CASE
        WHEN EXISTS (
          SELECT 1
          FROM applicant_careers ac
          WHERE ac.applicant_id = applicant.id
        )
        THEN 5
        ELSE 0
      END

      +

      CASE
        WHEN EXISTS (
          SELECT 1
          FROM applicant_objectives ao
          WHERE ao.applicant_id = applicant.id
        )
        THEN 5
        ELSE 0
      END

      +

      CASE
        WHEN EXISTS (
          SELECT 1
          FROM applicant_education ae
          WHERE ae.applicant_id = applicant.id
        )
        THEN 15
        ELSE 0
      END

      +

      CASE
        WHEN EXISTS (
          SELECT 1
          FROM applicant_positions apos
          WHERE apos.applicant_id = applicant.id
        )
        THEN 15
        ELSE 0
      END

      +

      CASE
        WHEN EXISTS (
          SELECT 1
          FROM applicant_tools at
          WHERE at.applicant_id = applicant.id
        )
        THEN 5
        ELSE 0
      END

      +

      CASE
        WHEN EXISTS (
          SELECT 1
          FROM applicant_software aso
          WHERE aso.applicant_id = applicant.id
        )
        THEN 5
        ELSE 0
      END

      +

      CASE
        WHEN EXISTS (
          SELECT 1
          FROM applicant_knowledge ak
          WHERE ak.applicant_id = applicant.id
        )
        THEN 5
        ELSE 0
      END

      +

      CASE
        WHEN EXISTS (
          SELECT 1
          FROM applicant_languages al
          WHERE al.applicant_id = applicant.id
        )
        THEN 5
        ELSE 0
      END

      +

      CASE
        WHEN EXISTS (
          SELECT 1
          FROM applicant_cultures acul
          WHERE acul.applicant_id = applicant.id
        )
        THEN 5
        ELSE 0
      END

      +

      CASE
        WHEN EXISTS (
          SELECT 1
          FROM applicant_proficiencies apf
          WHERE apf.applicant_id = applicant.id
        )
        THEN 3
        ELSE 0
      END

      +

      CASE
        WHEN EXISTS (
          SELECT 1
          FROM applicant_trainings atr
          WHERE atr.applicant_id = applicant.id
        )
        THEN 2
        ELSE 0
      END

      +

 CASE
  WHEN EXISTS (
    SELECT 1
    FROM applicant_referees r
    WHERE r.applicant_id = applicant.id
  )
  THEN 5
  ELSE 0
END
    ) >= :profileCompletion
    `,
        {
          profileCompletion: profile_completion,
        },
      );
    }
    // filter by compliation end
    qb.orderBy('applicant.created_at', 'DESC');

    const [applicants, total] = await qb
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    const data = await Promise.all(
      applicants.map(async (applicant) => {
        const applicant_position =
          await this.getJobSeekerApplicantPosition(applicant.id);

        const profile_completion =
          this.calculateProfileCompletion(applicant);

        // Remove internal counters
        delete (applicant as any).phoneCount;
        delete (applicant as any).addressCount;
        delete (applicant as any).educationCount;
        delete (applicant as any).positionCount;
        delete (applicant as any).toolsCount;
        delete (applicant as any).softwareCount;
        delete (applicant as any).knowledgeCount;
        delete (applicant as any).languageCount;
        delete (applicant as any).cultureCount;
        delete (applicant as any).proficiencyCount;
        delete (applicant as any).trainingCount;
        delete (applicant as any).refereeCount;
        delete (applicant as any).careerCount;
        delete (applicant as any).objectiveCount;

        return {
          ...applicant,
          user: applicant.user
            ? {
              id: applicant.user.id,
              email: applicant.user.email,
              username: applicant.user.username,
              created_at: applicant.user.created_at,
            }
            : null,
          applicant_position,
          profile_completion,
        };
      }),
    );

    return {
      success: true,
      message: 'Jobseekers fetched successfully',
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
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
  async getApplicantProfileCompletion(applicantId: number) {

    const applicant = await this.applicantsRepo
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

      // FIXED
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

      .where('applicant.id = :id', {
        id: applicantId,
      })

      .getOne();

    if (!applicant) {
      throw new NotFoundException('Applicant not found');
    }

    return {
      success: true,
      message: 'Profile completion retrieved successfully',
      data: {
        applicant_id: applicant.id,
        profile_completion: this.calculateProfileCompletion(applicant),
      },
    };
  }

  private async getJobSeekerApplicantPosition(
    applicantId: number,
  ): Promise<string | null> {

    const result = await this.applicantPositionsRepo
      .createQueryBuilder('ap')
      .innerJoin(
        'ap.position',
        'position'
      )
      .select(
        'position.position_name',
        'position_name'
      )
      .where(
        'ap.applicant_id = :applicantId',
        {
          applicantId,
        },
      )

      // latest applicant experience
      .orderBy(
        'ap.start_date',
        'DESC'
      )
      .limit(1)

      .getRawOne();


    return result?.position_name ?? null;
  }
  private async getApplicantPosition(
    applicantId: number,
  ): Promise<string | null> {

    const result = await this.applicationRepository
      .createQueryBuilder('aa')
      .innerJoin('aa.job', 'job')
      .leftJoin('job.position', 'position')
      .select('position.position_name', 'position_name')
      .where('aa.applicant_id = :applicantId', { applicantId })
      .orderBy('aa.created_at', 'DESC')
      .addOrderBy('aa.id', 'DESC')
      .limit(1)
      .getRawOne();

    return result?.position_name ?? null;
  }

  async getClientApplicants(
    user: Users,
    page = 1,
    limit = 20,
    search?: string,
    position?: string,
    education_level_id?: number,
    industry_id?: number,
    position_level_id?: number,
    profile_completion?: number,
  ) {
    const clientId = user.client_id;

    if (!clientId) {
      throw new NotFoundException('Client not found');
    }

    const qb = this.applicantsRepo
      .createQueryBuilder('applicant')

      .select([
        'applicant.id',
        'applicant.user_id',
        'applicant.first_name',
        'applicant.middle_name',
        'applicant.last_name',
        'applicant.picture',
        'applicant.background_picture',
        'applicant.created_at',
        // USER INFORMATION
        'user.id',
        'user.email',
        'user.username',
        'user.created_at',

        'featuredSubscriptions.id',
        'featuredSubscriptions.verify',
      ])


      // USER
      .leftJoin(
        'applicant.user',
        'user',
      )
      // Featured subscription
      .leftJoin(
        'applicant.featuredPlanSubscriptions',
        'featuredSubscriptions',
      )
      // Education
      .leftJoin(
        'applicant.applicant_education',
        'education',
      )
      .leftJoin(
        'education.education_level',
        'educationLevel',
      )
      .leftJoin(
        'applicant.positions',
        'applicantPosition'
      )

      .leftJoin(
        'applicantPosition.position',
        'position'
      )
      // Profile completion counts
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
        'applicant.cultureCount',
        'applicant.applicant_cultures',
      )
      .loadRelationCountAndMap(
        'applicant.proficiencyCount',
        'applicant.applicant_proficiencies',
      )
      .loadRelationCountAndMap(
        'applicant.trainingCount',
        'applicant.applicant_trainings',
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
        `
            (
            EXISTS (
            SELECT 1
            FROM applicant_applications aa
            INNER JOIN jobs j 
                ON j.id = aa.job_id
            WHERE aa.applicant_id = applicant.id
            AND aa.hide = 0
            AND j.client_id = :clientId
            )

            OR

            EXISTS (
            SELECT 1
            FROM applicant_listings al
            INNER JOIN jobs j2 
                ON j2.id = al.job_id
            WHERE al.applicant_id = applicant.id
            AND al.hide = 0
            AND j2.client_id = :clientId
            )
            )
            `,
        {
          clientId
        }
      )

    if (search) {
      qb.andWhere(
        `
    (
      applicant.first_name LIKE :search
      OR applicant.middle_name LIKE :search
      OR applicant.last_name LIKE :search
    )
    `,
        {
          search: `%${search}%`,
        },
      );
    }
    if (position) {
      qb.andWhere(
        `
    EXISTS (
      SELECT 1
      FROM applicant_positions ap
      INNER JOIN positions p
        ON p.id = ap.position_id
      WHERE ap.applicant_id = applicant.id
      AND p.position_name LIKE :position
    )
    `,
        {
          position: `%${position}%`,
        },
      );
    }
    if (education_level_id) {
      qb.andWhere(
        `
    EXISTS (
      SELECT 1
      FROM applicant_education ae
      WHERE ae.applicant_id = applicant.id
      AND ae.education_level_id = :educationLevelId
    )
    `,
        {
          educationLevelId: education_level_id,
        },
      );
    }
    if (industry_id) {
      qb.andWhere(
        `
    EXISTS (
      SELECT 1
      FROM applicant_positions ap
      WHERE ap.applicant_id = applicant.id
      AND ap.industry_id = :industryId
    )
    `,
        {
          industryId: industry_id,
        },
      );
    }
    if (position_level_id) {
      qb.andWhere(
        `
    EXISTS (
      SELECT 1
      FROM applicant_positions ap
      WHERE ap.applicant_id = applicant.id
      AND ap.position_level_id = :positionLevelId
    )
    `,
        {
          positionLevelId: position_level_id,
        },
      );
    }
    // filter by percentgae completion start 
    if (profile_completion !== undefined) {
      qb.andWhere(
        `
    (
      CASE
        WHEN
          applicant.first_name IS NOT NULL
          AND applicant.first_name != ''
          AND applicant.last_name IS NOT NULL
          AND applicant.last_name != ''
          AND applicant.gender_id IS NOT NULL
          AND applicant.dob IS NOT NULL
          AND applicant.picture IS NOT NULL
          AND applicant.picture != ''
          AND applicant.nationality_id IS NOT NULL
        THEN 15
        ELSE 0
      END

      +

      CASE
        WHEN
          EXISTS (
            SELECT 1
            FROM applicant_phones ap
            WHERE ap.applicant_id = applicant.id
          )
          AND EXISTS (
            SELECT 1
            FROM applicant_addresses aa
            WHERE aa.applicant_id = applicant.id
          )
        THEN 10
        ELSE 0
      END

      +

      CASE
        WHEN EXISTS (
          SELECT 1
          FROM applicant_careers ac
          WHERE ac.applicant_id = applicant.id
        )
        THEN 5
        ELSE 0
      END

      +

      CASE
        WHEN EXISTS (
          SELECT 1
          FROM applicant_objectives ao
          WHERE ao.applicant_id = applicant.id
        )
        THEN 5
        ELSE 0
      END

      +

      CASE
        WHEN EXISTS (
          SELECT 1
          FROM applicant_education ae
          WHERE ae.applicant_id = applicant.id
        )
        THEN 15
        ELSE 0
      END

      +

      CASE
        WHEN EXISTS (
          SELECT 1
          FROM applicant_positions apos
          WHERE apos.applicant_id = applicant.id
        )
        THEN 15
        ELSE 0
      END

      +

      CASE
        WHEN EXISTS (
          SELECT 1
          FROM applicant_tools at
          WHERE at.applicant_id = applicant.id
        )
        THEN 5
        ELSE 0
      END

      +

      CASE
        WHEN EXISTS (
          SELECT 1
          FROM applicant_software aso
          WHERE aso.applicant_id = applicant.id
        )
        THEN 5
        ELSE 0
      END

      +

      CASE
        WHEN EXISTS (
          SELECT 1
          FROM applicant_knowledge ak
          WHERE ak.applicant_id = applicant.id
        )
        THEN 5
        ELSE 0
      END

      +

      CASE
        WHEN EXISTS (
          SELECT 1
          FROM applicant_languages al
          WHERE al.applicant_id = applicant.id
        )
        THEN 5
        ELSE 0
      END

      +

      CASE
        WHEN EXISTS (
          SELECT 1
          FROM applicant_cultures acul
          WHERE acul.applicant_id = applicant.id
        )
        THEN 5
        ELSE 0
      END

      +

      CASE
        WHEN EXISTS (
          SELECT 1
          FROM applicant_proficiencies apf
          WHERE apf.applicant_id = applicant.id
        )
        THEN 3
        ELSE 0
      END

      +

      CASE
        WHEN EXISTS (
          SELECT 1
          FROM applicant_trainings atr
          WHERE atr.applicant_id = applicant.id
        )
        THEN 2
        ELSE 0
      END

      +

 CASE
  WHEN EXISTS (
    SELECT 1
    FROM applicant_referees r
    WHERE r.applicant_id = applicant.id
  )
  THEN 5
  ELSE 0
END
    ) >= :profileCompletion
    `,
        {
          profileCompletion: profile_completion,
        },
      );
    }
    // filter by compliation end
    qb.orderBy(
      'applicant.created_at',
      'DESC',
    );

    const [applicants, total] = await qb
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    const data = await Promise.all(
      applicants.map(async (applicant) => {
        const applicant_position =
          await this.getApplicantPosition(
            applicant.id,
          );


        const profile_completion =
          this.calculateProfileCompletion(
            applicant,
          );

        // remove internal counters
        delete (applicant as any).phoneCount;
        delete (applicant as any).addressCount;
        delete (applicant as any).educationCount;
        delete (applicant as any).positionCount;
        delete (applicant as any).toolsCount;
        delete (applicant as any).softwareCount;
        delete (applicant as any).knowledgeCount;
        delete (applicant as any).languageCount;
        delete (applicant as any).cultureCount;
        delete (applicant as any).proficiencyCount;
        delete (applicant as any).trainingCount;
        delete (applicant as any).refereeCount;
        delete (applicant as any).careerCount;
        delete (applicant as any).objectiveCount;

        return {
          ...applicant,
          user: applicant.user
            ? {
              id: applicant.user.id,
              email: applicant.user.email,
              username: applicant.user.username,
              created_at: applicant.user.created_at,
            }
            : null,
          applicant_position,
          profile_completion,
        };
      }),
    );
    return {
      success: true,
      message: 'Applicants fetched successfully',
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }




  async getMyApplicantProfileCompletion(userId: number) {
    const applicant = await this.applicantsRepo.findOne({
      where: { user_id: userId },
      select: ['id'],
    });

    if (!applicant) {
      throw new NotFoundException('Applicant profile was not found.');
    }

    const profile = await this.getApplicant(applicant.id);

    // Check whether the profile exists before accessing profile.data.
    if (!profile) {
      throw new NotFoundException('Applicant profile was not found.');
    }

    const completion = await this.getApplicantProfileCompletion(
      applicant.id,
    );
    return {
      success: true,
      message: 'Applicant profile and retrieved successfully',
      data: {
        applicant_id: applicant.id,
        ...profile.data,
        profile_completion: completion.data.profile_completion,
      },
    };
  }


  async checkJobApplicationEligibility(userId: number) {
    // Find the applicant linked to the authenticated user.
    const applicant = await this.applicantsRepo.findOne({
      where: { user_id: userId },
      select: ['id'],
    });

    if (!applicant) {
      throw new NotFoundException('Applicant profile was not found.');
    }

    // Reuse the existing profile completion calculation.
    const completion = await this.getApplicantProfileCompletion(
      applicant.id,
    );

    const profileCompletion = completion.data.profile_completion;
    const sections = profileCompletion.sections;

    // Required sections. Training and proficiency are optional.
    const requiredSections = [
      {
        key: 'basic_information',
        label: 'Basic information',
        message: 'Please complete your basic personal information.',
      },
      {
        key: 'contact_information',
        label: 'Contact information',
        message: 'Please add your phone number and address.',
      },
      {
        key: 'career_summary',
        label: 'Career summary',
        message: 'Please add your career summary.',
      },
      {
        key: 'objective',
        label: 'Career objective',
        message: 'Please add your career objective.',
      },
      {
        key: 'education',
        label: 'Education',
        message: 'Education is required. Please add your education details before applying for a job.',
      },
      {
        key: 'experience',
        label: 'Work experience',
        message: 'Please add your work experience.',
      },
      {
        key: 'tools',
        label: 'Tools',
        message: 'Please add your professional tools.',
      },
      {
        key: 'software',
        label: 'Software skills',
        message: 'Please add your software skills.',
      },
      {
        key: 'knowledge',
        label: 'Knowledge',
        message: 'Please add your professional knowledge.',
      },
      {
        key: 'languages',
        label: 'Languages',
        message: 'Please add your language proficiency.',
      },
      {
        key: 'culture',
        label: 'Culture',
        message: 'Please complete your cultural profile.',
      },
      {
        key: 'referees',
        label: 'Referees',
        message: 'Referees are required. Please add at least one referee before applying for a job.',
      },
    ] as const;

    const missingRequirements = requiredSections
      .filter(({ key }) => Number(sections[key] ?? 0) === 0)
      .map(({ key, label, message }) => ({
        section: key,
        label,
        message,
      }));

    const canApply = missingRequirements.length === 0;

    return {
      success: true,
      message: canApply
        ? 'Your profile meets the requirements. You can apply for a job.'
        : 'Please complete the required profile sections before applying.',
      data: {
        applicant_id: applicant.id,
        can_apply: canApply,
        profile_completion: profileCompletion,
        missing_requirements: missingRequirements,
        optional_sections: [
          {
            section: 'training',
            completed: Number(sections.training ?? 0) > 0,
            required: false,
          },
          {
            section: 'proficiency',
            completed: Number(sections.proficiency ?? 0) > 0,
            required: false,
          },
        ],
      },
    };
  }

  async getFeaturedApplicants(page = 1, limit = 20) {
    const currentPage = Math.max(1, Number(page) || 1);
    const perPage = Math.min(100, Math.max(1, Number(limit) || 20));
    const now = new Date();

    const query = this.applicantsRepo
      .createQueryBuilder('applicant')
      .innerJoin(
        'applicant.featuredPlanSubscriptions',
        'featuredSubscription',
        'featuredSubscription.verify = :verify',
        { verify: 1 },
      )
      .select([
        'applicant.id',
        'applicant.first_name',
        'applicant.middle_name',
        'applicant.last_name',
        'applicant.picture',
        'applicant.background_picture',
      ])
      .distinct(true)
      .orderBy('applicant.id', 'DESC');

    const [applicants, total] = await query
      .skip((currentPage - 1) * perPage)
      .take(perPage)
      .getManyAndCount();

    const ids = applicants.map((applicant) => applicant.id);

    if (ids.length === 0) {
      return {
        success: true,
        message: 'Featured applicants retrieved successfully.',
        data: [],
        pagination: {
          total,
          page: currentPage,
          per_page: perPage,
          total_pages: Math.ceil(total / perPage),
        },
      };
    }
    // Load statuses associated with the featured applicants
    const statusRecords = await this.applicantsRepo.manager
      .getRepository(ApplicantProfilePrivacy)
      .createQueryBuilder('applicantStatus')
      .leftJoinAndSelect('applicantStatus.status', 'status')
      .where('applicantStatus.applicant_id IN (:...ids)', { ids })
      .getMany();

    // Group statuses by applicant ID
    const statusMap = new Map<number, ApplicantProfilePrivacy[]>();

    for (const record of statusRecords) {
      if (record.applicant_id == null) continue;

      const existing = statusMap.get(record.applicant_id) ?? [];
      existing.push(record);
      statusMap.set(record.applicant_id, existing);
    }
    // Get existing stored view/like records (no SUM)
    const viewRecords = await this.applicantsRepo.manager
      .getRepository(ApplicantViews)
      .createQueryBuilder('views')
      .where('views.applicant_id IN (:...ids)', { ids })
      .getMany();
    // Get applicant ratings, excluding soft-deleted records
    const rateRecords = await this.applicantsRepo.manager
      .getRepository(ApplicantRate)
      .createQueryBuilder('rate')
      .where('rate.applicant_id IN (:...ids)', { ids })
      .orderBy('rate.created_at', 'DESC')
      .getMany();

    const rateMap = new Map<number, ApplicantRate[]>();

    for (const rate of rateRecords) {
      if (rate.applicant_id == null) continue;

      const records = rateMap.get(rate.applicant_id) ?? [];
      records.push(rate);
      rateMap.set(rate.applicant_id, records);
    }

    // Load address and country details
    const addresses = await this.applicantsRepo.manager
      .getRepository(Applicants)
      .createQueryBuilder('applicant')
      .leftJoinAndSelect('applicant.applicant_addresses', 'address')
      .leftJoinAndSelect('address.region', 'region')
      .leftJoinAndSelect('region.country', 'country')
      .where('applicant.id IN (:...ids)', { ids })
      .getMany();

    // Load current positions using the existing position repository
    // Load the latest position recorded on each applicant's profile
    const positions = await this.applicantPositionsRepo
      .createQueryBuilder('pos')
      .leftJoinAndSelect('pos.position', 'position')
      .where('pos.applicant_id IN (:...ids)', { ids })
      .orderBy('pos.start_date', 'DESC')
      .addOrderBy('pos.id', 'DESC')
      .getMany();

    const viewMap = new Map(
      viewRecords.map((view) => [view.applicant_id, view]),
    );

    const addressMap = new Map(
      addresses.map((applicant) => [
        applicant.id,
        (applicant as any).applicant_addresses ?? [],
      ]),
    );

    const positionMap = new Map<number, string>();

    for (const pos of positions) {
      const positionName = pos.position?.position_name;

      if (!positionMap.has(pos.applicant_id) && positionName) {
        const formattedPosition = this.formatPositionName(positionName);

        if (formattedPosition !== null) {
          positionMap.set(pos.applicant_id, formattedPosition);
        }
      }
    }

    const data = applicants.map((applicant) => {
      const view = viewMap.get(applicant.id);
      const applicantRates = rateMap.get(applicant.id) ?? [];

      return {
        id: applicant.id,
        first_name: applicant.first_name,
        middle_name: applicant.middle_name,
        last_name: applicant.last_name,
        picture: applicant.picture,
        background_picture: applicant.background_picture,

        // Stored view and like values
        view_number: view?.view_number ?? 0,
        like_number: view?.like_number ?? 0,

        // Applicant rating records
        applicantRates: (rateMap.get(applicant.id) ?? []).map((rate) => ({
          id: rate.id,
          user_id: rate.user_id,
          rate: rate.rate,
          comment: rate.comment,
          created_at: rate.created_at,
        })),

        address: (addressMap.get(applicant.id) ?? []).map(
          (address: any) => ({
            id: address.id,
            sub_location: address.sub_location ?? null,
            region: address.region
              ? {
                id: address.region.id,
                name: address.region.region_name,
                country: address.region.country
                  ? {
                    id: address.region.country.id,
                    name: address.region.country.name,
                  }
                  : null,
              }
              : null,
          }),
        ),
        status: (statusMap.get(applicant.id) ?? []).map((record) => ({
          id: record.id,
          status_id: record.status_id,
          status_name: record.status?.status_name ?? null,
          value: record.value,
        })),

        current_position: positionMap.get(applicant.id) ?? null,
      };
    });

    return {
      success: true,
      message: 'Featured applicants retrieved successfully.',
      data,
      total,
      page: currentPage,
      limit: perPage,
      totalPages: Math.ceil(total / perPage),

    };
  }
  async getFeaturedApplicantDetail(applicantId: number) {
    // 1. Verify the applicant has an active featured subscription.
    const featured = await this.applicantsRepo
      .createQueryBuilder('applicant')
      .innerJoin(
        'applicant.featuredPlanSubscriptions',
        'featuredSubscription',
        'featuredSubscription.verify = :verify',
        { verify: 1 },
      )
      .where('applicant.id = :id', { id: applicantId })
      .getOne();

    if (!featured) {
      return {
        success: false,
        message: 'Featured applicant not found',
        data: null,
      };
    }

    // 2. Retrieve the complete profile, including status
    // if you have added it to getApplicant().
    const result = await this.getApplicant(applicantId);

    if (!result?.data) {
      return {
        success: false,
        message: 'Applicant details not found',
        data: null,
      };
    }

    // 3. Fetch featured views and likes, and ratings.
    const [views, ratings] = await Promise.all([
      this.applicantsRepo.manager
        .getRepository(ApplicantViews)
        .findOne({
          where: { applicant_id: applicantId },
        }),

      this.applicantsRepo.manager
        .getRepository(ApplicantRate)
        .find({
          where: { applicant_id: applicantId },
        }),
    ]);

    // 4. Return the full applicant profile with featured details.
    return {
      success: true,
      message: 'Featured applicant details retrieved successfully',
      data: {
        ...result.data,
        featured: true,
        view_number: views?.view_number ?? 0,
        like_number: views?.like_number ?? 0,
        applicantRates: ratings,
      },
    };
  }

  async incrementFeaturedApplicantView(applicantId: number) {
    // Verify that applicant exists
    const applicant = await this.applicantsRepo.findOne({
      where: { id: applicantId },
      select: ['id'],
    });

    if (!applicant) {
      throw new NotFoundException('Applicant not found');
    }

    const featuredViewsRepo = this.applicantsRepo.manager.getRepository(
      ApplicantFeaturedView,
    );

    // Increment existing record
    const result = await featuredViewsRepo
      .createQueryBuilder()
      .update(ApplicantFeaturedView)
      .set({
        view_number: () => 'COALESCE(view_number, 0) + 1',
      })
      .where('applicant_id = :applicantId', { applicantId })
      .execute();

    // Create record if it does not exist
    if (result.affected === 0) {
      try {
        await featuredViewsRepo.save(
          featuredViewsRepo.create({
            applicant_id: applicantId,
            view_number: 1,
            like_number: 0,
          }),
        );
      } catch (error) {
        // Handle concurrent requests that create the same record
        const retry = await featuredViewsRepo
          .createQueryBuilder()
          .update(ApplicantFeaturedView)
          .set({
            view_number: () => 'COALESCE(view_number, 0) + 1',
          })
          .where('applicant_id = :applicantId', { applicantId })
          .execute();

        if (retry.affected === 0) {
          throw error;
        }
      }
    }

    const statistic = await featuredViewsRepo.findOne({
      where: { applicant_id: applicantId },
    });

    return {
      success: statistic?.view_number ?? 0,
      message: 'Featured applicant view incremented successfully',
    };
  }

  async checkJobMatch(
    userId: number,
    jobId: number,
  ) {
    // =========================================================
    // 1. FIND APPLICANT
    // =========================================================
    const applicant = await this.applicantsRepo.findOne({
      where: {
        user_id: userId,
      },
    });

    if (!applicant) {
      throw new NotFoundException(
        'Applicant profile was not found.',
      );
    }

    const applicantId = applicant.id;

    // =========================================================
    // 2. GET JOB
    // =========================================================
    const job = await this.applicantsRepo.manager
      .createQueryBuilder()
      .select([
        'job.id AS job_id',
        'job.title AS job_title',
        'job.position_id AS position_id',
        'job.position_level_id AS position_level_id',
        'job.industry_id AS industry_id',
        'job.years_experience AS years_experience',
        'position.position_name AS position_name',
        'positionLevel.position_name AS position_level_name',
        'industry.industry_name AS industry_name',
      ])
      .from('jobs', 'job')
      .leftJoin(
        'positions',
        'position',
        'position.id = job.position_id',
      )
      .leftJoin(
        'position_levels',
        'positionLevel',
        'positionLevel.id = job.position_level_id',
      )
      .leftJoin(
        'industries',
        'industry',
        'industry.id = job.industry_id',
      )
      .where('job.id = :jobId', {
        jobId,
      })
      .getRawOne();

    if (!job) {
      throw new NotFoundException(
        'Job was not found.',
      );
    }

    // =========================================================
    // 3. PROFILE COMPLETION
    // =========================================================
    const completion =
      await this.getApplicantProfileCompletion(
        applicantId,
      );

    const profileCompletion =
      completion.data.profile_completion;

    // =========================================================
    // 4. EXPERIENCE
    // Same calculation used by findJobsByApplicant()
    // =========================================================
    const experienceResult =
      await this.applicantsRepo.manager
        .createQueryBuilder()
        .select(
          `
                COALESCE(
                    SUM(
                        TIMESTAMPDIFF(
                            MONTH,
                            ap.start_date,
                            COALESCE(ap.end_date, NOW())
                        )
                    ),
                    0
                ) / 12.0
                `,
          'experience_years',
        )
        .from(
          'applicant_positions',
          'ap',
        )
        .where(
          'ap.applicant_id = :applicantId',
          {
            applicantId,
          },
        )
        .andWhere(
          'ap.start_date IS NOT NULL',
        )
        .andWhere(
          `
                ap.end_date IS NULL
                OR ap.end_date >= ap.start_date
                `,
        )
        .getRawOne();

    const applicantExperienceYears =
      Math.round(
        Number(
          experienceResult?.experience_years ?? 0,
        ) * 100,
      ) / 100;

    const requiredExperienceYears =
      Number(job.years_experience ?? 0);

    // =========================================================
    // 5. POSITION
    // POSITION IS MANDATORY
    // =========================================================
    const positionResult =
      await this.applicantsRepo.manager
        .createQueryBuilder()
        .select('ap.position_id', 'position_id')
        .addSelect(
          'position.position_name',
          'position_name',
        )
        .from(
          'applicant_positions',
          'ap',
        )
        .leftJoin(
          'positions',
          'position',
          'position.id = ap.position_id',
        )
        .where(
          'ap.applicant_id = :applicantId',
          {
            applicantId,
          },
        )
        .andWhere(
          'ap.position_id = :positionId',
          {
            positionId: job.position_id,
          },
        )
        .getRawMany();

    const positionMatched =
      positionResult.length > 0;

    const applicantPositions =
      await this.applicantPositionsRepo.find({
        where: {
          applicant_id: applicantId,
        },
        relations: [
          'position',
          'position_level',
          'industry',
        ],
      });

    // =========================================================
    // 6. POSITION LEVEL
    // =========================================================
    const positionLevelResult =
      await this.applicantsRepo.manager
        .createQueryBuilder()
        .from(
          'applicant_positions',
          'ap',
        )
        .where(
          'ap.applicant_id = :applicantId',
          {
            applicantId,
          },
        )
        .andWhere(
          'ap.position_level_id = :positionLevelId',
          {
            positionLevelId:
              job.position_level_id,
          },
        )
        .getCount();

    const positionLevelMatched =
      Number(job.position_level_id) > 0
        ? positionLevelResult > 0
        : true;

    // =========================================================
    // 7. INDUSTRY
    // =========================================================
    const industryResult =
      await this.applicantsRepo.manager
        .createQueryBuilder()
        .from(
          'applicant_positions',
          'ap',
        )
        .where(
          'ap.applicant_id = :applicantId',
          {
            applicantId,
          },
        )
        .andWhere(
          'ap.industry_id = :industryId',
          {
            industryId:
              job.industry_id,
          },
        )
        .getCount();

    const industryMatched =
      Number(job.industry_id) > 0
        ? industryResult > 0
        : true;

    // =========================================================
    // 8. EDUCATION LEVEL
    // =========================================================
    const educationResult =
      await this.applicantsRepo.manager
        .createQueryBuilder()
        .from(
          'applicant_education',
          'ae',
        )
        .innerJoin(
          'job_education',
          'je',
          'je.education_level_id = ae.education_level_id',
        )
        .where(
          'ae.applicant_id = :applicantId',
          {
            applicantId,
          },
        )
        .andWhere(
          'je.job_id = :jobId',
          {
            jobId,
          },
        )
        .getCount();

    // Check whether job actually has education requirements.
    const educationRequirementCount =
      await this.applicantsRepo.manager
        .createQueryBuilder()
        .from(
          'job_education',
          'je',
        )
        .where(
          'je.job_id = :jobId',
          {
            jobId,
          },
        )
        .getCount();

    const educationRequired =
      educationRequirementCount > 0;

    const educationMatched =
      educationRequired
        ? educationResult > 0
        : true;

    // =========================================================
    // 9. MAJOR
    // =========================================================
    const majorResult =
      await this.applicantsRepo.manager
        .createQueryBuilder()
        .from(
          'applicant_education',
          'ae',
        )
        .innerJoin(
          'job_majors',
          'jm',
          'jm.major_id = ae.major_id',
        )
        .where(
          'ae.applicant_id = :applicantId',
          {
            applicantId,
          },
        )
        .andWhere(
          'jm.job_id = :jobId',
          {
            jobId,
          },
        )
        .getCount();

    const majorRequirementCount =
      await this.applicantsRepo.manager
        .createQueryBuilder()
        .from(
          'job_majors',
          'jm',
        )
        .where(
          'jm.job_id = :jobId',
          {
            jobId,
          },
        )
        .getCount();

    const majorRequired =
      majorRequirementCount > 0;

    const majorMatched =
      majorRequired
        ? majorResult > 0
        : true;

    // =========================================================
    // 10. COURSE
    // =========================================================
    const courseResult =
      await this.applicantsRepo.manager
        .createQueryBuilder()
        .from(
          'applicant_education',
          'ae',
        )
        .innerJoin(
          'job_courses',
          'jc',
          'jc.course_id = ae.course_id',
        )
        .where(
          'ae.applicant_id = :applicantId',
          {
            applicantId,
          },
        )
        .andWhere(
          'jc.job_id = :jobId',
          {
            jobId,
          },
        )
        .getCount();

    const courseRequirementCount =
      await this.applicantsRepo.manager
        .createQueryBuilder()
        .from(
          'job_courses',
          'jc',
        )
        .where(
          'jc.job_id = :jobId',
          {
            jobId,
          },
        )
        .getCount();

    const courseRequired =
      courseRequirementCount > 0;

    const courseMatched =
      courseRequired
        ? courseResult > 0
        : true;

    // =========================================================
    // 11. KNOWLEDGE
    // =========================================================
    const knowledgeResult =
      await this.applicantsRepo.manager
        .createQueryBuilder()
        .from(
          'applicant_knowledge',
          'ak',
        )
        .innerJoin(
          'job_knowledge',
          'jk',
          'jk.knowledge_id = ak.knowledge_id',
        )
        .where(
          'ak.applicant_id = :applicantId',
          {
            applicantId,
          },
        )
        .andWhere(
          'jk.job_id = :jobId',
          {
            jobId,
          },
        )
        .getCount();

    const knowledgeRequirementCount =
      await this.applicantsRepo.manager
        .createQueryBuilder()
        .from(
          'job_knowledge',
          'jk',
        )
        .where(
          'jk.job_id = :jobId',
          {
            jobId,
          },
        )
        .getCount();

    const knowledgeRequired =
      knowledgeRequirementCount > 0;

    const knowledgeMatched =
      knowledgeRequired
        ? knowledgeResult > 0
        : true;

    // =========================================================
    // 12. PERSONALITIES
    // =========================================================
    const personalityResult =
      await this.applicantsRepo.manager
        .createQueryBuilder()
        .from(
          'applicant_personalities',
          'ap',
        )
        .innerJoin(
          'job_personalities',
          'jp',
          'jp.personality_id = ap.personality_id',
        )
        .where(
          'ap.applicant_id = :applicantId',
          {
            applicantId,
          },
        )
        .andWhere(
          'jp.job_id = :jobId',
          {
            jobId,
          },
        )
        .getCount();

    const personalityRequirementCount =
      await this.applicantsRepo.manager
        .createQueryBuilder()
        .from(
          'job_personalities',
          'jp',
        )
        .where(
          'jp.job_id = :jobId',
          {
            jobId,
          },
        )
        .getCount();

    const personalityRequired =
      personalityRequirementCount > 0;

    const personalityMatched =
      personalityRequired
        ? personalityResult > 0
        : true;

    // =========================================================
    // 13. CULTURE
    // =========================================================
    const cultureResult =
      await this.applicantsRepo.manager
        .createQueryBuilder()
        .from(
          'applicant_cultures',
          'ac',
        )
        .innerJoin(
          'job_cultures',
          'jc',
          'jc.culture_id = ac.culture_id',
        )
        .where(
          'ac.applicant_id = :applicantId',
          {
            applicantId,
          },
        )
        .andWhere(
          'jc.job_id = :jobId',
          {
            jobId,
          },
        )
        .getCount();

    const cultureRequirementCount =
      await this.applicantsRepo.manager
        .createQueryBuilder()
        .from(
          'job_cultures',
          'jc',
        )
        .where(
          'jc.job_id = :jobId',
          {
            jobId,
          },
        )
        .getCount();

    const cultureRequired =
      cultureRequirementCount > 0;

    const cultureMatched =
      cultureRequired
        ? cultureResult > 0
        : true;

    // =========================================================
    // 14. LANGUAGES
    // =========================================================
    const languageResult =
      await this.applicantsRepo.manager
        .createQueryBuilder()
        .from(
          'applicant_languages',
          'al',
        )
        .innerJoin(
          'job_languages',
          'jl',
          'jl.language_id = al.language_id',
        )
        .where(
          'al.applicant_id = :applicantId',
          {
            applicantId,
          },
        )
        .andWhere(
          'jl.job_id = :jobId',
          {
            jobId,
          },
        )
        .getCount();

    const languageRequirementCount =
      await this.applicantsRepo.manager
        .createQueryBuilder()
        .from(
          'job_languages',
          'jl',
        )
        .where(
          'jl.job_id = :jobId',
          {
            jobId,
          },
        )
        .getCount();

    const languageRequired =
      languageRequirementCount > 0;

    const languageMatched =
      languageRequired
        ? languageResult > 0
        : true;

    // =========================================================
    // 15. TOOLS
    // =========================================================
    const toolResult =
      await this.applicantsRepo.manager
        .createQueryBuilder()
        .from(
          'applicant_tools',
          'at',
        )
        .innerJoin(
          'job_tools',
          'jt',
          'jt.tool_id = at.tool_id',
        )
        .where(
          'at.applicant_id = :applicantId',
          {
            applicantId,
          },
        )
        .andWhere(
          'jt.job_id = :jobId',
          {
            jobId,
          },
        )
        .getCount();

    const toolRequirementCount =
      await this.applicantsRepo.manager
        .createQueryBuilder()
        .from(
          'job_tools',
          'jt',
        )
        .where(
          'jt.job_id = :jobId',
          {
            jobId,
          },
        )
        .getCount();

    const toolRequired =
      toolRequirementCount > 0;

    const toolMatched =
      toolRequired
        ? toolResult > 0
        : true;

    // =========================================================
    // 16. SOFTWARE
    // =========================================================
    const softwareResult =
      await this.applicantsRepo.manager
        .createQueryBuilder()
        .from(
          'applicant_software',
          'asw',
        )
        .innerJoin(
          'job_software',
          'js',
          'js.software_id = asw.software_id',
        )
        .where(
          'asw.applicant_id = :applicantId',
          {
            applicantId,
          },
        )
        .andWhere(
          'js.job_id = :jobId',
          {
            jobId,
          },
        )
        .getCount();

    const softwareRequirementCount =
      await this.applicantsRepo.manager
        .createQueryBuilder()
        .from(
          'job_software',
          'js',
        )
        .where(
          'js.job_id = :jobId',
          {
            jobId,
          },
        )
        .getCount();

    const softwareRequired =
      softwareRequirementCount > 0;

    const softwareMatched =
      softwareRequired
        ? softwareResult > 0
        : true;

    // =========================================================
    // 17. EXPERIENCE
    // =========================================================
    const experienceRequired =
      requiredExperienceYears > 0;

    const experienceMatched =
      !experienceRequired ||
      applicantExperienceYears >=
      requiredExperienceYears;

    // =========================================================
    // 18. BUILD REQUIREMENTS
    // =========================================================
    const requirements = [
      {
        name: 'position',
        label: 'Position',
        required: true,
        matched: positionMatched,
        required_value: {
          id: Number(job.position_id),
          name: job.position_name,
        },
        applicant_values:
          applicantPositions.map(
            item => ({
              id: item.position?.id,
              name:
                item.position
                  ?.position_name ??
                null,
            }),
          ),
      },

      {
        name: 'position_level',
        label: 'Position Level',
        required:
          Number(job.position_level_id) > 0,
        matched: positionLevelMatched,
        required_value: {
          id:
            Number(
              job.position_level_id,
            ),
          name:
            job.position_level_name,
        },
        applicant_values:
          applicantPositions.map(
            item => ({
              id:
                item.position_level
                  ?.id,
              name:
                item.position_level
                  ?.position_name ??
                null,
            }),
          ),
      },

      {
        name: 'industry',
        label: 'Industry',
        required:
          Number(job.industry_id) > 0,
        matched: industryMatched,
        required_value: {
          id: Number(job.industry_id),
          name: job.industry_name,
        },
        applicant_values:
          applicantPositions.map(
            item => ({
              id:
                item.industry?.id,
              name:
                item.industry
                  ?.industry_name ??
                null,
            }),
          ),
      },

      {
        name: 'education',
        label: 'Education Level',
        required: educationRequired,
        matched: educationMatched,
      },

      {
        name: 'major',
        label: 'Major',
        required: majorRequired,
        matched: majorMatched,
      },

      {
        name: 'course',
        label: 'Course',
        required: courseRequired,
        matched: courseMatched,
      },

      {
        name: 'knowledge',
        label: 'Knowledge',
        required: knowledgeRequired,
        matched: knowledgeMatched,
      },

      {
        name: 'personality',
        label: 'Personality',
        required: personalityRequired,
        matched: personalityMatched,
      },

      {
        name: 'culture',
        label: 'Culture',
        required: cultureRequired,
        matched: cultureMatched,
      },

      {
        name: 'language',
        label: 'Language',
        required: languageRequired,
        matched: languageMatched,
      },

      {
        name: 'tools',
        label: 'Tools',
        required: toolRequired,
        matched: toolMatched,
      },

      {
        name: 'software',
        label: 'Software',
        required: softwareRequired,
        matched: softwareMatched,
      },

      {
        name: 'experience',
        label: 'Experience',
        required: experienceRequired,
        matched: experienceMatched,
        required_years:
          requiredExperienceYears,
        applicant_years:
          applicantExperienceYears,
      },
    ];

    // =========================================================
    // 19. SCORE
    //
    // POSITION IS A GATE.
    // It is NOT included in the percentage denominator.
    // =========================================================
    const scoredRequirements =
      requirements.filter(
        requirement =>
          requirement.required &&
          requirement.name !== 'position',
      );

    const matchedRequirements =
      scoredRequirements.filter(
        requirement =>
          requirement.matched,
      );

    const totalRequired =
      scoredRequirements.length;

    const totalMatched =
      matchedRequirements.length;

    const matchPercentage =
      totalRequired > 0
        ? Math.round(
          (totalMatched / totalRequired) * 100,
        )
        : 100;





    // =========================================================
    // 20. MISSING REQUIREMENTS
    // =========================================================
    const missingRequirements =
      requirements
        .filter(
          requirement =>
            requirement.required &&
            !requirement.matched,
        )
        .map(requirement => ({
          name: requirement.name,
          label: requirement.label,
          reason:
            requirement.name ===
              'position'
              ? 'Your profile position does not match the required job position.'
              : `Your profile does not match the required ${requirement.label.toLowerCase()}.`,
        }));

    // =========================================================
    // 21. CAN APPLY
    // =========================================================
    const canApply =
      positionMatched &&
      matchPercentage >= 50;

    // =========================================================
    // 22. RETURN
    // =========================================================
    return {
      success: true,
      message:
        canApply
          ? 'Your profile matches this job.'
          : 'Your profile does not sufficiently match this job.',

      data: {
        applicant_id: applicantId,

        job: {
          id: Number(job.job_id),
          title: job.job_title,
          position: {
            id: Number(job.position_id),
            name: job.position_name,
          },
          position_level: {
            id:
              Number(
                job.position_level_id,
              ),
            name:
              job.position_level_name,
          },
          industry: {
            id: Number(job.industry_id),
            name: job.industry_name,
          },
          years_experience:
            requiredExperienceYears,
        },



        match: {
          percentage: matchPercentage,
          position_match:
            positionMatched,
          // can_apply: canApply,
          matched_requirements:
            totalMatched,
          required_requirements:
            totalRequired,
          missing_requirements:
            missingRequirements.length,
          recommendation:
            this.getRecommendation(
              matchPercentage,
            ),
        },

        requirements,

        // missing_requirements:
        //   missingRequirements,
      },
    };
  }

  private getRecommendation(
    matchPercentage: number,
  ): string {
    if (matchPercentage >= 80) {
      return 'Excellent Match';
    }

    if (matchPercentage >= 70) {
      return 'Strong Match';
    }

    if (matchPercentage >= 50) {
      return 'Good Match';
    }

    if (matchPercentage >= 30) {
      return 'Partial Match';
    }

    return 'Low Match';
  }

}
