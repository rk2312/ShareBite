const nodemailer = require('nodemailer');

function getTransport() {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!host || !user || !pass) {
    console.warn('SMTP env not configured; skipping email send');
    return null;
  }
  const secure = port === 465; // true for 465, false for other ports
  return nodemailer.createTransport({ host, port, secure, auth: { user, pass } });
}

async function sendEmail({ to, subject, html, text }) {
  const transporter = getTransport();
  if (!transporter) return false;
  try {
    await transporter.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to,
      subject,
      text,
      html,
    });
    return true;
  } catch (e) {
    console.error('Email send failed:', e);
    return false;
  }
}

module.exports = { sendEmail };
