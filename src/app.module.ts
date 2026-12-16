// src/app.module.ts
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { DatabaseModule } from './db/database.module'; // Import your database module
import { CvbuilderModule } from './cvbuilder/cvbuilder.module';
import { EmployerUserService } from './employer/services/employer-user.service';
import { RegionsModule } from './regions/regions.module';
import { RegionsController } from './regions/regions.controller';
import { RegionsService } from './regions/regions.service';
import { CountriesController } from './Countries/countries.controller';
import { CountriesService } from './Countries/countries.service';
import { CountriesModule } from './Countries/countries.module';
import { LanguagesModule } from './languages/languages.module';
import { SoftwaresModule } from './softwares/softwares.module';
import { ToolsModule } from './tools/tools.module';
import { CulturesModule } from './cultures/cultures.module';
import { SalaryRangesModule } from './salaryRanges/salary-ranges.module';
import { EducationLevelsModule } from './educations/education-levels.module';
import { CollegesModule } from './colleges/colleges.module';
import { CoursesModule } from './courses/courses.module';
import { GendersModule } from './genders/genders.module';
import { IndustriesModule } from './industries/industries.module';
import { KnowledgeModule } from './knowledge/knowledge.module';
import { MajorsModule } from './majors/majors.module';
import { OrganizationsModule } from './organizations/organizations.module';
import { PersonalitiesModule } from './personalities/personalities.module';
import { PositionsModule } from './positions/positions.module';
import { ProficienciesModule } from './proficiencies/proficiencies.module';
import { MalitalStatusesModule } from './maritalstatuses/malital-statuses.module';
import { LanguageReadsModule } from './languagereads/language-reads.module';
import { LanguageSpeaksModule } from './languagespeaks/language-speaks.module';
import { JobsModule } from './jobs/jobs.module';
import { JobMetasModule } from './jobs/modules/job-metas.module';
import { JobEducationModule } from './jobs/modules/job-education.module';
import { JobLanguagesModule } from './jobs/modules/job-languages.module';
import { JobReportTosModule } from './jobs/modules/job-report-tos.module';
import { JobRequirementsModule } from './jobs/modules/job-requirements.module';
import { JobOtherRequirementsModule } from './jobs/modules/job-other-requirements.module';
import { AuthModule } from './auth/auth.module';
import { EmployerController } from './employer/employer.controller';
import { EmployerModule } from './employer/employer.module';
import { CompanySizesModule } from './companysize/company-sizes.module';
import { MetaKeywordsModule } from './metas/meta-keywords.module';
import { CompanyTypeModule } from './companytype/company-type.module';
import { StagesModule } from './stage/stages.module';
import { PositionLevelsModule } from './positionlevel/position-levels.module';
import { TasksModule } from './tasks/tasks.module';
import { JobSettingsModule } from './jobs/modules/job-settings.module';
import { ApplicantStagesModule } from './stage/applicant-stages.module';
import { JobUniversalTypesModule } from './jobtypes/job-universal-types.module';
import { LanguageWritesModule } from './Languagewrites/language-writes.module';
import { LanguageUnderstandsModule } from './languageunderstands/language-understands.module';
import { ClientStaffModule } from './client/client-staff.module';
import { InterviewTypeModule } from './interviewtype/interview-type.module';
import { ApplicantModule } from './applicants/applicant.module';
import { JobMatchModule } from './jobs/modules/job-match.module';
import { UsersModule } from './users/users.module';
import { ClientStaffPositionsModule } from './client-staff-positions/client-staff-positions.module';
import { PermissionModule } from './permission/permission.module';
import { AdminModule } from './admin/admin.module';
import { PaymentModule } from './payment/payment.module';
import { SubscriptionPlanFeaturesModule } from './subscriptions/subscription-plan-features.module';
import { SubscriptionPlansModule } from './subscriptions/subscription-plans.module';
import { TermConditionTypesModule } from './admin/term-condition-types/term-condition-types.module';
import { TermConditionModule } from './admin/term-condition/term-condition.module';
import { AdminSubscriptionModule } from './admin/subscription/admin-subscription.module';
import { AdminClientsModule } from './admin/Clients/admin-clients.module';
import { AdminJobsModule } from './admin/job/admin-jobs.module';
import { AdminApplicantsModule } from './admin/Applicants/admin-applicants.module';
import { NotificationsModule } from './notifications/notifications.module';
import { ScheduleModule } from '@nestjs/schedule';
import { EvaluationModule } from './evaluation/evaluation.module';
import { EvaluationSummaryModule } from './evaluation/evaluation-summary.module';
import { RemarkModule } from './evaluation/remark.module';
import { BenefitModule } from './benefit/benefit.module';
import { InterviewActionModule } from './universals/interviewaction/interview-action.module';
import { EvaluationCriteriaModule } from './evaluation/evaluation-criteria.module';
import { ApplicantLanguagesModule } from './applicants/languages/applicant-languages.module';
import { ApplicantRefereesModule } from './applicants/referee/applicant-referees.module';
import { ApplicantToolsModule } from './applicants/tools/applicant-tools.module';
import { ApplicantSoftwareModule } from './applicants/softwares/applicant-software.module';
import { ApplicantCulturesModule } from './applicants/cultures/applicant-cultures.module';
import { ApplicantPersonalitiesModule } from './applicants/personalities/applicant-personalities.module';
import { ApplicantKnowledgeModule } from './applicants/skills/applicant-knowledge.module';
import { ApplicantCareersModule } from './applicants/about/applicant-career-profile.module';
import { ApplicantObjectivesModule } from './applicants/objective/applicant-objective.module';
import { ApplicantEducationModule } from './applicants/educations/applicant-education.module';
import { ApplicantTrainingsModule } from './applicants/training/applicant-trainings.module';
import { ApplicantProficienciesModule } from './applicants/proficiencies/applicant-proficiencies.module';
import { ApplicantPositionsModule } from './applicants/positions/applicant-positions.module';
import { ApplicantAddressesModule } from './applicants/addresses/applicant-addresses.module';
import { ApplicantIndustryTagsModule } from './applicants/industry-tags/applicant-industry-tags.module';
import { ApplicantJobsModule } from './applicants/jobs/applicant-jobs.module';
import { ApplicantDashboardModule } from './applicants/dashboard/applicant-dashboard.module';
import { BookmarksModule } from './applicants/cv-builder/Bookmark/bookmarks.module';
import { ApplicantSavedResumesModule } from './applicants/cv-builder/cv/applicant-saved-resumes.module';
import { TaxCalculationModule } from './tax-calculation/tax-calculation.module';
import { ApplicantEmployersModule } from './applicants/employer/applicant-employers.module';
import { ExperienceTypes } from './entities/experience-types.entity';
import { ExperienceTypesModule } from './experience-types/experience-types.module';
import { ApplicantProfilePrivacyModule } from './applicants/privacy/applicant-profile-privacy.module';
import { HomepageModule } from './website/homepage/homepage.module';
import { SocialMediaModule } from './social-media/social-media.module';
import { BlogPostsModule } from './articles/blog-posts.module';
import { ApplicationModule } from './applications/application.module';
import { PositionCategoriesModule } from './position-categories/position-categories.module';
import { CorrespondenceModule } from './correspondence/correspondence.module';
import { CvPdfModule } from './cv-pdf/cv-pdf.module';
import { RecruiterEmployersModule } from './recruiter/recruiter-employer.module';
import { ApplicantFileModule } from './applicants/files/applicant-file.module';
import { CvDownloadLogsModule } from './cv-download-logs/cv-download-logs.module';
import { CvTemplateDownloadsModule } from './cv-template-downloads/cv-template-downloads.module';
import { ReportsModule } from './admin/reports/reports.module';
import { ContactModule } from './website/contact/contact.module';
import { NonUserApplicationsModule } from './non-user-applications/non-user-applications.module';
 
 
 



// ... other imports

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    ScheduleModule.forRoot(),   // ← must be her
    DatabaseModule, // Use your database module instead of direct TypeOrmModule

    CvbuilderModule, AuthModule, EmployerModule, CompanySizesModule, MetaKeywordsModule, JobSettingsModule,
    RegionsModule, CountriesModule, CompanyTypeModule, StagesModule, PositionLevelsModule, TasksModule, ApplicantStagesModule,
    LanguagesModule, SoftwaresModule, ToolsModule, CulturesModule, SalaryRangesModule, EducationLevelsModule,
    CollegesModule, CoursesModule, GendersModule, IndustriesModule, KnowledgeModule, MajorsModule, OrganizationsModule,
    PersonalitiesModule, PositionsModule, ProficienciesModule, MalitalStatusesModule, LanguageReadsModule,
    LanguageSpeaksModule, JobsModule, JobMetasModule, JobEducationModule, JobLanguagesModule, JobReportTosModule,
    JobRequirementsModule, JobOtherRequirementsModule, JobUniversalTypesModule, LanguageWritesModule, LanguageUnderstandsModule, ClientStaffModule,
    InterviewTypeModule, ApplicantModule, JobMatchModule, UsersModule, ClientStaffModule, ClientStaffPositionsModule, PermissionModule, PaymentModule, SubscriptionPlanFeaturesModule,
    SubscriptionPlansModule, TermConditionTypesModule, TermConditionModule, AdminSubscriptionModule, AdminClientsModule,
    BenefitModule,InterviewActionModule,EvaluationCriteriaModule,

    //admin  moudel here
    AdminModule, AdminJobsModule, AdminApplicantsModule, NotificationsModule, EvaluationModule,EvaluationSummaryModule,RemarkModule,

    // APPLICANT
    ApplicantLanguagesModule,ApplicantRefereesModule,ApplicantToolsModule,ApplicantSoftwareModule,ApplicantCulturesModule,
    ApplicantPersonalitiesModule,ApplicantKnowledgeModule,ApplicantCareersModule, ApplicantObjectivesModule,ApplicantEducationModule,
    ApplicantTrainingsModule,ApplicantProficienciesModule,ApplicantPositionsModule,ApplicantAddressesModule,ApplicantIndustryTagsModule,
    ApplicantJobsModule,ApplicantDashboardModule,BookmarksModule,ApplicantSavedResumesModule, TaxCalculationModule,ApplicantEmployersModule,
    ExperienceTypesModule,ApplicantProfilePrivacyModule,HomepageModule,SocialMediaModule, BlogPostsModule,ApplicationModule,PositionCategoriesModule,
    CorrespondenceModule, CvPdfModule, RecruiterEmployersModule,ApplicantFileModule,CvDownloadLogsModule,CvTemplateDownloadsModule,ReportsModule,ContactModule,
    NonUserApplicationsModule,
    
    

  ],
  // controllers: [EmployerController,
  //   RegionsController, CountriesController],
  // providers: [EmployerUserService, RegionsService, CountriesService],

})
export class AppModule { }