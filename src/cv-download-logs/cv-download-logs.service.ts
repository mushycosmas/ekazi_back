 import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import type { Request } from 'express';

import { UAParser } from 'ua-parser-js';

import { CreateCvDownloadLogDto } from './dto/create-cv-download-log.dto';
import { CvDownloadLog } from 'src/entities/cv-download-log.entity';

@Injectable()
export class CvDownloadLogsService {
  constructor(
    @InjectRepository(CvDownloadLog)
    private readonly cvDownloadLogRepository: Repository<CvDownloadLog>,
  ) {}

  /**
   * Get real client IP
   */
  private getClientIp(req: Request): string | null {
    const forwardedFor = req.headers['x-forwarded-for'];

    let ipAddress: string | null = null;

    if (forwardedFor) {
      ipAddress = Array.isArray(forwardedFor)
        ? forwardedFor[0]
        : forwardedFor.split(',')[0].trim();
    } else {
      ipAddress =
        req.ip ||
        req.socket?.remoteAddress ||
        null;
    }

    if (ipAddress?.startsWith('::ffff:')) {
      ipAddress = ipAddress.substring(7);
    }

    return ipAddress;
  }

  /**
   * Get country and city from IP
   */
  private async getIpLocation(ip: string | null) {
    if (!ip) {
      return {
        country: null,
        city: null,
      };
    }

    // Localhost cannot be resolved by ipinfo
    if (
      ip === '::1' ||
      ip === '127.0.0.1' ||
      ip === 'localhost'
    ) {
      return {
        country: null,
        city: null,
      };
    }

    try {
      const token = process.env.IPINFO_TOKEN;

      if (!token) {
        console.warn(
          'IPINFO_TOKEN is not configured',
        );

        return {
          country: null,
          city: null,
        };
      }

      const response = await fetch(
        `https://ipinfo.io/${encodeURIComponent(ip)}?token=${token}`,
      );

      if (!response.ok) {
        console.warn(
          `IPInfo request failed: ${response.status}`,
        );

        return {
          country: null,
          city: null,
        };
      }

      const data = await response.json();

      return {
        country: this.getCountryName(
          data?.country ?? null,
        ),
        city: data?.city ?? null,
      };
    } catch (error) {
      console.error(
        'IP location lookup failed:',
        error,
      );

      // Location failure must NOT stop CV download
      return {
        country: null,
        city: null,
      };
    }
  }

  /**
   * Convert country code to country name
   */
  private getCountryName(
    countryCode: string | null,
  ): string | null {
    if (!countryCode) {
      return null;
    }

    const countries: Record<string, string> = {
      TZ: 'Tanzania',
      KE: 'Kenya',
      UG: 'Uganda',
      RW: 'Rwanda',
      BI: 'Burundi',
      ZA: 'South Africa',
      NG: 'Nigeria',
      GH: 'Ghana',
      ET: 'Ethiopia',
      EG: 'Egypt',
      US: 'United States',
      GB: 'United Kingdom',
      CA: 'Canada',
      DE: 'Germany',
      FR: 'France',
      IN: 'India',
      CN: 'China',
      AE: 'United Arab Emirates',
      SA: 'Saudi Arabia',
    };

    return (
      countries[countryCode.toUpperCase()] ??
      countryCode
    );
  }

  /**
   * Create download log automatically
   */
  async create(
    dto: CreateCvDownloadLogDto,
    req: Request,
  ) {
    const userAgent =
      req.headers['user-agent'] || null;

    const parser = new UAParser(
      userAgent || '',
    );

    const agent = parser.getResult();

    const device =
      agent.device?.type || 'desktop';

    const deviceVendor =
      agent.device?.vendor || null;

    const deviceModel =
      agent.device?.model || null;

    const osName =
      agent.os?.name || null;

    const osVersion =
      agent.os?.version || null;

    const os = osName
      ? `${osName}${
          osVersion ? ` ${osVersion}` : ''
        }`
      : null;

    const browserName =
      agent.browser?.name || null;

    const browserVersion =
      agent.browser?.version || null;

    const browser = browserName
      ? `${browserName}${
          browserVersion
            ? ` ${browserVersion}`
            : ''
        }`
      : null;

    const ipAddress =
      this.getClientIp(req);

    // IP → country + city
    const location =
      await this.getIpLocation(ipAddress);

    const now = new Date();

    // Day of month: 1 - 31
    const hour = now.getHours();
    const day = now.getDate();

    const log =
      this.cvDownloadLogRepository.create({
        ...dto,

        ip_address: ipAddress,
        user_agent: userAgent,

        device,
        device_vendor: deviceVendor,
        device_model: deviceModel,

        os,
        os_version: osVersion,

        browser,
        browser_version: browserVersion,

        country: location.country,
        city: location.city,

        hour,
        day,
      });

    const saved =
      await this.cvDownloadLogRepository.save(
        log,
      );

    return {
      success: true,
      message:
        'CV download log created successfully',
      data: saved,
    };
  }

  async findAll() {
    const logs =
      await this.cvDownloadLogRepository.find({
        order: {
          id: 'DESC',
        },
      });

    return {
      success: true,
      message:
        'CV download logs retrieved successfully',
      data: logs,
    };
  }

  async findOne(id: number) {
    const log =
      await this.cvDownloadLogRepository.findOne({
        where: { id },
      });

    if (!log) {
      throw new NotFoundException(
        'CV download log not found',
      );
    }

    return {
      success: true,
      message:
        'CV download log retrieved successfully',
      data: log,
    };
  }

  async findByCountry(country: string) {
    const logs =
      await this.cvDownloadLogRepository.find({
        where: { country },
        order: {
          id: 'DESC',
        },
      });

    return {
      success: true,
      message:
        'Country download logs retrieved successfully',
      data: logs,
    };
  }

  async findByDay(day: number) {
    const logs =
      await this.cvDownloadLogRepository.find({
        where: { day },
        order: {
          id: 'DESC',
        },
      });

    return {
      success: true,
      message:
        'Daily CV download logs retrieved successfully',
      data: logs,
    };
  }
}