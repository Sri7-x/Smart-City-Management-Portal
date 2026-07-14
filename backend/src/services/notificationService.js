import nodemailer from 'nodemailer';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Setup Nodemailer transporter if configured
const isSmtpConfigured = process.env.SMTP_USER && process.env.SMTP_PASS;
let transporter = null;

if (isSmtpConfigured) {
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: process.env.SMTP_PORT === '465',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });
}

// Setup Twilio if configured
const isTwilioConfigured =
  process.env.TWILIO_ACCOUNT_SID &&
  process.env.TWILIO_AUTH_TOKEN &&
  process.env.TWILIO_FROM_NUMBER;

export class NotificationService {
  /**
   * General notification dispatch trigger.
   * Inserts into DB for in-app alert, then dispatches email/SMS if credentials exist.
   */
  static async sendNotification({ userId, title, message, complaintId = null, phone = null, email = null }) {
    try {
      // 1. Always create In-App Database Notification
      const dbNotification = await prisma.notification.create({
        data: {
          userId,
          title,
          message,
          complaintId,
          isRead: false
        }
      });

      console.log(`[IN-APP NOTIFICATION] Saved alert for User ${userId}: "${title} - ${message}"`);

      // 2. Send SMS if phone number is provided
      if (phone) {
        if (isTwilioConfigured) {
          try {
            // Lazy load Twilio to prevent crashes if credentials are bad
            const { default: twilio } = await import('twilio');
            const client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
            await client.messages.create({
              body: `${title}: ${message}`,
              from: process.env.TWILIO_FROM_NUMBER,
              to: phone
            });
            console.log(`[SMS SENT] SMS dispatched to ${phone}`);
          } catch (smsError) {
            console.error('[SMS ERROR] Failed to send SMS via Twilio:', smsError.message);
          }
        } else {
          console.log(`[SMS SIMULATION] To: ${phone} | Body: ${title} - ${message}`);
        }
      }

      // 3. Send Email if email is provided
      if (email) {
        if (isSmtpConfigured && transporter) {
          try {
            await transporter.sendMail({
              from: process.env.EMAIL_FROM || '"Smart City Portal" <noreply@smartcity.gov>',
              to: email,
              subject: title,
              text: message,
              html: `
                <div style="font-family: sans-serif; padding: 20px; border: 1px solid #eee; border-radius: 8px; max-width: 600px;">
                  <h2 style="color: #1e3a8a;">${title}</h2>
                  <p style="font-size: 16px; color: #374151; line-height: 1.5;">${message}</p>
                  ${complaintId ? `<p style="margin-top: 20px;"><a href="http://localhost:5173/citizen/track/${complaintId}" style="background-color: #2563eb; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; font-weight: bold;">Track Complaint</a></p>` : ''}
                  <hr style="margin-top: 30px; border: 0; border-top: 1px solid #eee;"/>
                  <p style="font-size: 12px; color: #9ca3af;">This is an automated notification from the Smart City Management Portal. Please do not reply directly to this email.</p>
                </div>
              `
            });
            console.log(`[EMAIL SENT] Email dispatched to ${email}`);
          } catch (emailError) {
            console.error('[EMAIL ERROR] Failed to send email via SMTP:', emailError.message);
          }
        } else {
          console.log(`[EMAIL SIMULATION] To: ${email} | Subject: ${title} | Body: ${message}`);
        }
      }

      return dbNotification;
    } catch (error) {
      console.error('Failed to register/send notifications:', error);
    }
  }

  /**
   * Notify Citizen on specific status changes
   */
  static async notifyStatusChange(complaint, newStatus, remarks = '') {
    // If anonymous, we don't have a citizen user to alert via private notifications
    if (complaint.isAnonymous || !complaint.citizenId) return;

    try {
      const citizen = await prisma.user.findUnique({
        where: { id: complaint.citizenId }
      });

      if (!citizen) return;

      const title = `Complaint Status Updated: ${complaint.id}`;
      let message = `The status of your complaint "${complaint.title}" has been updated to "${newStatus}".`;
      if (remarks) {
        message += ` Remarks: "${remarks}"`;
      }

      await this.sendNotification({
        userId: citizen.id,
        title,
        message,
        complaintId: complaint.id,
        phone: citizen.phone,
        email: citizen.email
      });
    } catch (error) {
      console.error('Error triggering status change notification:', error);
    }
  }
}
