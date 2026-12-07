import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Preview,
  Section,
  Text,
} from '@react-email/components';
import { CSSProperties } from 'react';

export interface NotificationEmailTemplateProps {
  actionLabel: string;
  actionUrl: string;
  message: string;
  previewText?: string;
  recipientName: string;
  title: string;
}

const bodyStyle: CSSProperties = {
  backgroundColor: '#f4f6f8',
  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
  margin: 0,
  padding: '32px 16px',
};

const containerStyle: CSSProperties = {
  backgroundColor: '#ffffff',
  border: '1px solid #e5e7eb',
  borderRadius: '12px',
  margin: '0 auto',
  maxWidth: '520px',
  padding: '32px',
};

const brandStyle: CSSProperties = {
  color: '#111827',
  fontSize: '20px',
  fontWeight: 700,
  letterSpacing: '-0.02em',
  margin: '0 0 24px 0',
};

const headingStyle: CSSProperties = {
  color: '#111827',
  fontSize: '18px',
  fontWeight: 600,
  lineHeight: '26px',
  margin: '0 0 12px 0',
};

const textStyle: CSSProperties = {
  color: '#374151',
  fontSize: '15px',
  lineHeight: '24px',
  margin: '0 0 16px 0',
};

const quoteBoxStyle: CSSProperties = {
  backgroundColor: '#f9fafb',
  borderLeft: '3px solid #6366f1',
  borderRadius: '6px',
  color: '#4b5563',
  fontSize: '14px',
  fontStyle: 'italic',
  lineHeight: '22px',
  margin: '0 0 24px 0',
  padding: '12px 16px',
};

const ctaSectionStyle: CSSProperties = {
  margin: '24px 0',
};

const buttonStyle: CSSProperties = {
  backgroundColor: '#4f46e5',
  borderRadius: '8px',
  color: '#ffffff',
  display: 'inline-block',
  fontSize: '14px',
  fontWeight: 600,
  padding: '12px 20px',
  textDecoration: 'none',
};

const dividerStyle: CSSProperties = {
  borderColor: '#e5e7eb',
  margin: '24px 0 16px 0',
};

const footerStyle: CSSProperties = {
  color: '#9ca3af',
  fontSize: '12px',
  lineHeight: '18px',
  margin: 0,
};

export function NotificationEmailTemplate({
  actionLabel,
  actionUrl,
  message,
  previewText,
  recipientName,
  title,
}: NotificationEmailTemplateProps) {
  return (
    <Html>
      <Head />
      <Preview>{message}</Preview>
      <Body style={bodyStyle}>
        <Container style={containerStyle}>
          <Text style={brandStyle}>Innogram</Text>
          <Heading style={headingStyle}>{title}</Heading>
          <Text style={textStyle}>Hi {recipientName},</Text>
          <Text style={textStyle}>{message}</Text>
          {previewText ? <Section style={quoteBoxStyle}>“{previewText}”</Section> : null}
          <Section style={ctaSectionStyle}>
            <Button href={actionUrl} style={buttonStyle}>
              {actionLabel}
            </Button>
          </Section>
          <Hr style={dividerStyle} />
          <Text style={footerStyle}>
            You received this email because email notifications are enabled for your Innogram
            account. You can adjust your notification preferences in your profile settings.
          </Text>
        </Container>
      </Body>
    </Html>
  );
}
