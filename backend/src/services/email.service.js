import nodemailer from 'nodemailer';
import { getEnv } from '../config/env.js';
import { AppError } from '../utils/errors.js';

let transporter;

function getTransporter() {
  const { gmailUser, gmailAppPassword } = getEnv();
  if (!gmailUser || !gmailAppPassword) {
    throw new AppError(503, 'Email delivery is not configured on the server.');
  }

  if (!transporter) {
    transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: gmailUser,
        pass: gmailAppPassword.replace(/\s/g, ''),
      },
    });
  }
  return transporter;
}

function getFromAddress() {
  const { gmailUser, emailFrom } = getEnv();
  return emailFrom || `KATA Tickets <${gmailUser}>`;
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[char]);
}

async function sendMail(message) {
  try {
    await getTransporter().sendMail({ from: getFromAddress(), ...message });
  } catch (error) {
    console.error('Email delivery failed:', error.message);
    throw new AppError(503, 'Email delivery failed. Please try again later.');
  }
}

export function createEmailService() {
  return {
    sendOtpEmail: ({ email, name, otp, purpose }) => {
      const action = purpose === 'REGISTER' ? 'verify your KATA account' : 'sign in to KATA';
      return sendMail({
        to: email,
        subject: 'Your KATA verification code',
        text: `Hi ${name || 'there'},\n\nYour code to ${action} is ${otp}. It expires in 10 minutes. If you did not request this, you can ignore this email.`,
        html: `<p>Hi ${escapeHtml(name || 'there')},</p><p>Your code to ${escapeHtml(action)} is:</p><p style="font-size:28px;font-weight:bold;letter-spacing:6px">${escapeHtml(otp)}</p><p>This code expires in 10 minutes. If you did not request it, you can ignore this email.</p>`,
      });
    },

    sendTicketEmail: ({ email, name, booking }) => {
      const event = booking.event;
      const details = [
        `Booking ID: ${booking.id}`,
        `Event: ${event.name}`,
        `Event code: ${event.eventCode}`,
        `Date: ${new Date(event.dateTime).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}`,
        `Venue: ${event.venue}`,
        `Tickets: ${booking.tickets}`,
        `Total paid: INR ${booking.totalPrice}`,
      ].join('\n');

      return sendMail({
        to: email,
        subject: `Ticket confirmation: ${event.name}`,
        text: `Hi ${name || 'there'},\n\nYour payment is confirmed. Your ticket details are below.\n\n${details}\n\nPlease keep your booking ID for reference.\n\nKATA Events`,
        html: `<p>Hi ${escapeHtml(name || 'there')},</p><p>Your payment is confirmed. Your ticket details:</p><dl><dt>Booking ID</dt><dd>${escapeHtml(booking.id)}</dd><dt>Event</dt><dd>${escapeHtml(event.name)}</dd><dt>Event code</dt><dd>${escapeHtml(event.eventCode)}</dd><dt>Date</dt><dd>${escapeHtml(new Date(event.dateTime).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }))}</dd><dt>Venue</dt><dd>${escapeHtml(event.venue)}</dd><dt>Tickets</dt><dd>${escapeHtml(booking.tickets)}</dd><dt>Total paid</dt><dd>INR ${escapeHtml(booking.totalPrice)}</dd></dl><p>Please keep your booking ID for reference.</p><p>KATA Events</p>`,
      });
    },
  };
}
