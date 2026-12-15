import nodemailer, { type Transporter } from 'nodemailer';

export type OtpPurpose = 'REGISTRATION' | 'PASSWORD_RESET';

export class EmailService {
  private readonly transporter: Transporter | null;
  private readonly deliveryMode: string;

  constructor() {
    this.deliveryMode = process.env.OTP_DELIVERY_MODE || 'both';

    if (!['console', 'email', 'both'].includes(this.deliveryMode)) {
      throw new Error('Invalid OTP_DELIVERY_MODE.');
    }

    if (this.deliveryMode === 'console') {
      this.transporter = null;
      return;
    }

    const host = process.env.SMTP_HOST;
    const port = Number(process.env.SMTP_PORT || 465);
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;

    if (!host || !user || !pass) {
      throw new Error('SMTP configuration is missing.');
    }

    this.transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    });
  }

  async sendOtpEmail(email: string, otp: string, purpose: OtpPurpose): Promise<void> {
    const isRegistration = purpose === 'REGISTRATION';

    if (this.deliveryMode === 'console' || this.deliveryMode === 'both') {
      console.log(`Purpose: ${purpose}`);
      console.log(`Email: ${email}`);
      console.log(`OTP: ${otp}`);
      console.log('Expires in: 5 minutes');
    }

    if (this.deliveryMode === 'console') return;

    if (!this.transporter) {
      throw new Error('Email transporter is not configured.');
    }

    await this.transporter.sendMail({
      from: {
        name: 'SkillConnect AI',
        address: process.env.SMTP_FROM || process.env.SMTP_USER!,
      },
      to: email,
      subject: isRegistration
        ? 'Verify your SkillConnect AI account'
        : 'SkillConnect AI password reset',
      text: `Your verification code is ${otp}. It expires in 5 minutes. Do not share this code with anyone.`,
      html: `
        <div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:30px;color:#1e293b;">
          <h2 style="color:#2563eb;">SkillConnect AI</h2>
          <h3>${isRegistration ? 'Verify your email address' : 'Reset your password'}</h3>
          <p>Use the verification code below.</p>
          <div style="background:#eff6ff;padding:20px;text-align:center;border-radius:12px;">
            <h1 style="letter-spacing:10px;color:#1d4ed8;">${otp}</h1>
          </div>
          <p>This code expires in <strong>5 minutes</strong>.</p>
          <p>Never share your verification code.</p>
        </div>
      `,
    });
  }
}
