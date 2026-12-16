
import {
  Injectable,
  InternalServerErrorException,
  BadRequestException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { ReportFilterDto } from './dto/report-filter.dto';

@Injectable()
export class ReportsService {
  constructor(private readonly dataSource: DataSource) { }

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

      case 'custom': {
        if (!dto.start_date || !dto.end_date) {
          throw new BadRequestException(
            'start_date and end_date are required for custom period',
          );
        }

        startDate = new Date(`${dto.start_date}T00:00:00`);
        const lastDate = new Date(`${dto.end_date}T00:00:00`);

        if (
          Number.isNaN(startDate.getTime()) ||
          Number.isNaN(lastDate.getTime()) ||
          startDate > lastDate
        ) {
          throw new BadRequestException('Invalid date range');
        }

        // Include the complete end date.
        endDate = new Date(lastDate);
        endDate.setDate(endDate.getDate() + 1);
        break;
      }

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

  // DASHBOARD SUMMARY
  async getDashboardSummary(dto: ReportFilterDto) {
    try {
      const { startDate, endDate } = this.getDateRange(dto);
      const params = [startDate, endDate];

      const [users, applicants, employers, jobs, subscriptions] =
        await Promise.all([
          this.dataSource.query(`
            SELECT COUNT(*) AS total
            FROM users
          `),

          this.dataSource.query(`
            SELECT COUNT(*) AS total
            FROM applicants
          `),

          this.dataSource.query(`
            SELECT COUNT(*) AS total
            FROM clients
          `),

          this.dataSource.query(
            `
            SELECT COUNT(*) AS total
            FROM jobs
            WHERE created_at >= ?
              AND created_at < ?
            `,
            params,
          ),

          this.dataSource.query(
            `
            SELECT COUNT(*) AS total
            FROM subscriptions
            WHERE created_at >= ?
              AND created_at < ?
            `,
            params,
          ),
        ]);

      return {
        success: true,
        message: 'Dashboard report fetched successfully',
        data: {
          total_users: Number(users[0]?.total ?? 0),
          applicants: Number(applicants[0]?.total ?? 0),
          employers: Number(employers[0]?.total ?? 0),
          jobs_posted: Number(jobs[0]?.total ?? 0),
          subscriptions: Number(subscriptions[0]?.total ?? 0),
        },
      };
    } catch (error) {
      if (error instanceof BadRequestException) throw error;

      console.error('Dashboard Summary Error:', error);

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
      const params = [startDate, endDate];

      console.log('REPORT FILTER:', dto);
      console.log('START DATE:', startDate);
      console.log('END DATE:', endDate);

      const [jobs, applications, applicants] = await Promise.all([
        this.dataSource.query(
          `
    SELECT
      DATE_FORMAT(created_at, '%Y-%m') AS month,
      COUNT(*) AS total
    FROM jobs
    WHERE created_at IS NOT NULL
      AND created_at >= ?
      AND created_at < ?
    GROUP BY DATE_FORMAT(created_at, '%Y-%m')
    ORDER BY month ASC
    `,
          params,
        ),
        this.dataSource.query(
          `
    SELECT
      DATE_FORMAT(created_at, '%Y-%m') AS month,
      COUNT(*) AS total
    FROM applicant_applications
    WHERE created_at IS NOT NULL
      AND created_at >= ?
      AND created_at < ?
    GROUP BY DATE_FORMAT(created_at, '%Y-%m')
    ORDER BY month ASC
    `,
          params,
        ),
        this.dataSource.query(
          `
    SELECT
      DATE_FORMAT(created_at, '%Y-%m') AS month,
      COUNT(*) AS total
    FROM applicants
    WHERE created_at IS NOT NULL
      AND created_at >= ?
      AND created_at < ?
    GROUP BY DATE_FORMAT(created_at, '%Y-%m')
    ORDER BY month ASC
    `,
          params,
        ),
      ]);

      return {
        success: true,
        message: 'Key trends fetched successfully',
        data: {
          jobs_posted: jobs.map((item) => ({
            month: item.month,
            total: Number(item.total),
          })),

          applications: applications.map((item) => ({
            month: item.month,
            total: Number(item.total),
          })),

          new_applicants: applicants.map((item) => ({
            month: item.month,
            total: Number(item.total),
          })),
        },
      };
    } catch (error) {
      if (error instanceof BadRequestException) throw error;

      console.error('Key Trends Error:', error);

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
      `
      SELECT COUNT(*) AS total_jobs
      FROM jobs
      WHERE created_at >= ?
        AND created_at < ?
      `,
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
      `
      SELECT COUNT(*) AS total_applications
      FROM job_applications
      WHERE created_at >= ?
        AND created_at < ?
      `,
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
      `
      SELECT COUNT(*) AS total_shortlisted
      FROM shortlists
      WHERE created_at >= ?
        AND created_at < ?
      `,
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
      `
      SELECT COUNT(*) AS total_interviews
      FROM interviews
      WHERE created_at >= ?
        AND created_at < ?
      `,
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
      `
      SELECT COUNT(*) AS total_subscriptions
      FROM subscriptions
      WHERE created_at >= ?
        AND created_at < ?
      `,
      [startDate, endDate],
    );

    return {
      success: true,
      message: 'Subscriptions report fetched successfully',
      data: data[0],
    };
  }
}
