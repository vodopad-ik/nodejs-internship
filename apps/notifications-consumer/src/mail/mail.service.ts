import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { render, toPlainText } from '@react-email/render';
import * as nodemailer from 'nodemailer';
import { Transporter } from 'nodemailer';
import { createElement } from 'react';
import {
  CLIENT_APP_URL_DEFAULT,
  SMTP_FROM_DEFAULT,
  SMTP_HOST_DEFAULT,
  SMTP_PORT_DEFAULT,
} from './constants/mail.constants';
import { NotificationEmailTemplate } from './templates/notification-email.template';

export interface SendNotificationEmailParams {
  actionLabel: string;
  actionPath: string;
  message: string;
  previewText?: string;
  recipientName: string;
  title: string;
  to: string;
}

@Injectable()
export class MailService implements OnModuleInit {
  private clientAppUrl = CLIENT_APP_URL_DEFAULT;
  private fromAddress = SMTP_FROM_DEFAULT;
  private readonly logger = new Logger(MailService.name);
  private transporter: Transporter;

  constructor(private readonly configService: ConfigService) {}

  onModuleInit(): void {
    const host = this.configService.get<string>('SMTP_HOST', SMTP_HOST_DEFAULT);
    const port = Number(this.configService.get<number>('SMTP_PORT', SMTP_PORT_DEFAULT));
    const secure = this.configService.get<string>('SMTP_SECURE', 'false') === 'true';
    const user = this.configService.get<string>('SMTP_USER', '');
    const pass = this.configService.get<string>('SMTP_PASS', '');

    this.fromAddress = this.configService.get<string>('SMTP_FROM', SMTP_FROM_DEFAULT);
    this.clientAppUrl = this.configService
      .get<string>('CLIENT_APP_URL', CLIENT_APP_URL_DEFAULT)
      .replace(/\/+$/, '');

    this.transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      ...(user ? { auth: { user, pass } } : {}),
    });
  }

  async sendNotificationEmail(params: SendNotificationEmailParams): Promise<void> {
    const normalizedPath = params.actionPath.startsWith('/')
      ? params.actionPath
      : `/${params.actionPath}`;
    const actionUrl = `${this.clientAppUrl}${normalizedPath}`;

    const templateElement = createElement(NotificationEmailTemplate, {
      actionLabel: params.actionLabel,
      actionUrl,
      message: params.message,
      previewText: params.previewText,
      recipientName: params.recipientName,
      title: params.title,
    });

    try {
      const html = await render(templateElement);
      const text = toPlainText(html);

      await this.transporter.sendMail({
        from: this.fromAddress,
        to: params.to,
        subject: `Innogram — ${params.title}`,
        html,
        text,
      });
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      this.logger.error(`Failed to send notification email to ${params.to}: ${errorMessage}`);
    }
  }
}
