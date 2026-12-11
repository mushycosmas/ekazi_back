 import {
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';

import { CreateContactDto } from './dto/create-contact.dto';

import * as fs from 'fs';
import * as path from 'path';
import * as Handlebars from 'handlebars';

import { MailService } from 'src/mail/mail.service';

@Injectable()
export class ContactService {
  constructor(
    private readonly mailService: MailService,
  ) {}

  async sendMessage(dto: CreateContactDto) {
    try {
      await this.sendContactEmail(dto);

      return {
        success: true,
        message: 'Your message has been sent successfully',
      };
    } catch (error) {
      throw new InternalServerErrorException({
        success: false,
        message: 'Failed to send contact message',
        error: error.message,
      });
    }
  }

  private async sendContactEmail(dto: CreateContactDto) {
    const templateData = {
      subject: `New Contact Message from ${dto.name}`,
      email: dto.email,
      name: dto.name,
      message: dto.message,
    };

    const templatePath = path.join(
      process.cwd(),
      'src',
      'mail',
      'templates',
      'contact',
      'contact-us.template.html',
    );

    const source = fs.readFileSync(templatePath, 'utf8');

    const template = Handlebars.compile(source);

    const html = template(templateData);

    await this.mailService.sendMail({
      from: `"${process.env.MAIL_FROM_NAME}" <${process.env.MAIL_FROM_ADDRESS}>`,
      to: 'info@ekazi.co.tz',
      replyTo: templateData.email,
      subject: templateData.subject,
      html,
    });
  }
}