 import {
  Injectable,
  InternalServerErrorException,
  BadRequestException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { ReportFilterDto } from './dto/report-filter.dto';

@Injectable()
export class ReportsService {
  constructor(
    private readonly dataSource: DataSource,
  ) {}

  // DATE FILTER
  private getDateRange(dto: ReportFilterDto) {
  const now = new Date();

  let startDate: Date;
  let endDate: Date;

  switch (dto.period ?? 'this_month') {
    case 'this_month':
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      endDate = new Date(now.getFullYear(), now.getMonth() + 1, 1);
      break;

    case 'last_month':
      startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      endDate = new Date(now.getFullYear(), now.getMonth(), 1);
      break;

    case 'this_year':
      startDate = new Date(now.getFullYear(), 0, 1);
      endDate = new Date(now.getFullYear() + 1, 0, 1);
      break;

    case 'custom':
      if (!dto.start_date || !dto.end_date) {
        throw new BadRequestException(
          'start_date and end_date are required for custom period',
        );
      }

      startDate = new Date(`${dto.start_date}T00:00:00`);
      endDate = new Date(`${dto.end_date}T00:00:00`);
      endDate.setDate(endDate.getDate() + 1);

      if (startDate >= endDate) {
        throw new BadRequestException('Invalid date range');
      }
      break;

    default:
      throw new BadRequestException('Invalid report period');
  }

  return {
    startDate: this.formatSqlDate(startDate),
    endDate: this.formatSqlDate(endDate),
  };
}

private formatSqlDate(date: Date): string {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
}
  // private getDateRange(dto: ReportFilterDto) {
  //   const now = new Date();

  //   let startDate: Date;
  //   let endDate: Date;

  //   switch (dto.period || 'this_month') {
  //     case 'this_month':
  //       startDate = new Date(now.getFullYear(), now.getMonth(), 1);
  //       endDate = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  //       break;

  //     case 'last_month':
  //       startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  //       endDate = new Date(now.getFullYear(), now.getMonth(), 1);
  //       break;

  //     case 'this_year':
  //       startDate = new Date(now.getFullYear(), 0, 1);
  //       endDate = new Date(now.getFullYear() + 1, 0, 1);
  //       break;

  //     case 'custom':
  //       if (!dto.start_date || !dto.end_date) {
  //         throw new BadRequestException(
  //           'start_date and end_date are required for custom period',
  //         );
  //       }

  //       startDate = new Date(dto.start_date);
  //       endDate = new Date(dto.end_date);

  //       if (
  //         Number.isNaN(startDate.getTime()) ||
  //         Number.isNaN(endDate.getTime()) ||
  //         startDate > endDate
  //       ) {
  //         throw new BadRequestException('Invalid date range');
  //       }

  //       // Include the full end date.
  //       endDate.setDate(endDate.getDate() + 1);
  //       break;

  //     default:
  //       throw new BadRequestException('Invalid report period');
  //   }

  //   return { startDate, endDate };
  // }

  // DASHBOARD SUMMARY
  async getDashboardSummary(dto: ReportFilterDto) {
    try {
      const { startDate, endDate } = this.getDateRange(dto);

      const [
        users,
        applicants,
        employers,
        jobs,
        applications,
        shortlisted,
        interviews,
        subscriptions,
      ] = await Promise.all([
        this.dataSource.query(
          `SELECT COUNT(*) AS total FROM users`,
        ),

        this.dataSource.query(
          `SELECT COUNT(*) AS total FROM applicants`,
        ),

        this.dataSource.query(
          `SELECT COUNT(*) AS total FROM clients`,
        ),

        this.dataSource.query(
          `SELECT COUNT(*) AS total
           FROM jobs
           WHERE created_at >= ? AND created_at < ?`,
          [startDate, endDate],
        ),

        this.dataSource.query(
          `SELECT COUNT(*) AS total
           FROM job_applications
           WHERE created_at >= ? AND created_at < ?`,
          [startDate, endDate],
        ),

        this.dataSource.query(
          `SELECT COUNT(*) AS total
           FROM shortlists
           WHERE created_at >= ? AND created_at < ?`,
          [startDate, endDate],
        ),

        this.dataSource.query(
          `SELECT COUNT(*) AS total
           FROM interviews
           WHERE created_at >= ? AND created_at < ?`,
          [startDate, endDate],
        ),

        this.dataSource.query(
          `SELECT COUNT(*) AS total
           FROM subscriptions
           WHERE created_at >= ? AND created_at < ?`,
          [startDate, endDate],
        ),
      ]);

      return {
        success: true,
        message: 'Dashboard report fetched successfully',
        data: {
          total_users: Number(users[0].total),
          applicants: Number(applicants[0].total),
          employers: Number(employers[0].total),
          jobs_posted: Number(jobs[0].total),
          applications: Number(applications[0].total),
          shortlisted: Number(shortlisted[0].total),
          interviews: Number(interviews[0].total),
          subscriptions: Number(subscriptions[0].total),
        },
      };
    } catch (error) {
      if (error instanceof BadRequestException) throw error;

      throw new InternalServerErrorException({
        success: false,
        message: 'Failed to fetch dashboard summary',
        error: error.message,
      });
    }
  }

  // KEY TRENDS: MONTHLY REPORT
 async getKeyTrends(dto: ReportFilterDto) {
  try {
    const { startDate, endDate } = this.getDateRange(dto);

    const dateCondition = `
      WHERE created_at >= ?
      AND created_at < ?
    `;

    const params = [startDate, endDate];

    const [jobs, applications, applicants] = await Promise.all([
      // JOBS POSTED
      this.dataSource.query(
        `
        SELECT
          DATE_FORMAT(created_at, '%Y-%m') AS month,
          COUNT(*) AS total
        FROM jobs
       
        GROUP BY DATE_FORMAT(created_at, '%Y-%m')
        ORDER BY month ASC
        `,
        params,
      ),

      // APPLICATIONS
      this.dataSource.query(
        `
        SELECT
          DATE_FORMAT(created_at, '%Y-%m') AS month,
          COUNT(*) AS total
        FROM applicant_applications
       
        GROUP BY DATE_FORMAT(created_at, '%Y-%m')
        ORDER BY month ASC
        `,
        params,
      ),

      // NEW APPLICANTS
      this.dataSource.query(
        `
        SELECT
          DATE_FORMAT(created_at, '%Y-%m') AS month,
          COUNT(*) AS total
        FROM applicants
   
        GROUP BY DATE_FORMAT(created_at, '%Y-%m')
        ORDER BY month ASC
        `,
        params,
      ),
    ]);
    //  ${dateCondition}
    return {
      success: true,
      message: 'Key trends fetched successfully',
      data: {
        jobs_posted: jobs,
        applications,
        new_applicants: applicants,
      },
    };
  } catch (error) {
    if (error instanceof BadRequestException) throw error;

    throw new InternalServerErrorException({
      success: false,
      message: 'Failed to fetch key trends',
      error: error.message,
    });
  }
}
  // USERS REPORT
  async getUsersReport() {
    const data = await this.dataSource.query(`
      SELECT COUNT(*) AS total_users
      FROM users
    `);

    return {
      success: true,
      message: 'Users report fetched successfully',
      data: data[0],
    };
  }

  // APPLICANTS REPORT
  async getApplicantsReport() {
    const data = await this.dataSource.query(`
      SELECT COUNT(*) AS total_applicants
      FROM applicants
    `);

    return {
      success: true,
      message: 'Applicants report fetched successfully',
      data: data[0],
    };
  }

  // EMPLOYERS REPORT
  async getEmployersReport() {
    const data = await this.dataSource.query(`
      SELECT COUNT(*) AS total_employers
      FROM clients
    `);

    return {
      success: true,
      message: 'Employers report fetched successfully',
      data: data[0],
    };
  }

  // JOBS REPORT
  async getJobsReport(dto: ReportFilterDto) {
    const { startDate, endDate } = this.getDateRange(dto);

    const data = await this.dataSource.query(
      `SELECT COUNT(*) AS total_jobs
       FROM jobs
       WHERE created_at >= ? AND created_at < ?`,
      [startDate, endDate],
    );

    return {
      success: true,
      message: 'Jobs report fetched successfully',
      data: data[0],
    };
  }

  // APPLICATIONS REPORT
  async getApplicationsReport(dto: ReportFilterDto) {
    const { startDate, endDate } = this.getDateRange(dto);

    const data = await this.dataSource.query(
      `SELECT COUNT(*) AS total_applications
       FROM job_applications
       WHERE created_at >= ? AND created_at < ?`,
      [startDate, endDate],
    );

    return {
      success: true,
      message: 'Applications report fetched successfully',
      data: data[0],
    };
  }

  // SHORTLISTS REPORT
  async getShortlistsReport(dto: ReportFilterDto) {
    const { startDate, endDate } = this.getDateRange(dto);

    const data = await this.dataSource.query(
      `SELECT COUNT(*) AS total_shortlisted
       FROM shortlists
       WHERE created_at >= ? AND created_at < ?`,
      [startDate, endDate],
    );

    return {
      success: true,
      message: 'Shortlists report fetched successfully',
      data: data[0],
    };
  }

  // INTERVIEWS REPORT
  async getInterviewsReport(dto: ReportFilterDto) {
    const { startDate, endDate } = this.getDateRange(dto);

    const data = await this.dataSource.query(
      `SELECT COUNT(*) AS total_interviews
       FROM interviews
       WHERE created_at >= ? AND created_at < ?`,
      [startDate, endDate],
    );

    return {
      success: true,
      message: 'Interviews report fetched successfully',
      data: data[0],
    };
  }

  // SUBSCRIPTIONS REPORT
  async getSubscriptionsReport(dto: ReportFilterDto) {
    const { startDate, endDate } = this.getDateRange(dto);

    const data = await this.dataSource.query(
      `SELECT COUNT(*) AS total_subscriptions
       FROM subscriptions
       WHERE created_at >= ? AND created_at < ?`,
      [startDate, endDate],
    );

    return {
      success: true,
      message: 'Subscriptions report fetched successfully',
      data: data[0],
    };
  }
}