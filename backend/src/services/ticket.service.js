import { AppError } from '../utils/errors.js';

const EMAIL_CLAIM_MS = 5 * 60 * 1000;

export async function deliverTicketEmail(prisma, emailService, booking) {
  if (booking.ticketEmailSentAt) return { sent: true };

  const now = new Date();
  const staleClaimBefore = new Date(now.getTime() - EMAIL_CLAIM_MS);
  const claimed = await prisma.booking.updateMany({
    where: {
      id: booking.id,
      status: 'CONFIRMED',
      ticketEmailSentAt: null,
      OR: [
        { ticketEmailClaimedAt: null },
        { ticketEmailClaimedAt: { lt: staleClaimBefore } },
      ],
    },
    data: { ticketEmailClaimedAt: now },
  });

  if (claimed.count !== 1) {
    const current = await prisma.booking.findUnique({ where: { id: booking.id } });
    return { sent: Boolean(current?.ticketEmailSentAt), pending: !current?.ticketEmailSentAt };
  }

  try {
    await emailService.sendTicketEmail({
      email: booking.user.email,
      name: booking.user.name,
      booking,
    });
  } catch (error) {
    await prisma.booking.updateMany({
      where: { id: booking.id, ticketEmailClaimedAt: now },
      data: { ticketEmailClaimedAt: null },
    });
    throw error;
  }

  const markedSent = await prisma.booking.updateMany({
    where: { id: booking.id, ticketEmailClaimedAt: now, ticketEmailSentAt: null },
    data: { ticketEmailSentAt: new Date(), ticketEmailClaimedAt: null },
  });
  if (markedSent.count !== 1) {
    throw new AppError(500, 'Ticket email was sent but its delivery status could not be saved.');
  }

  return { sent: true };
}
