ALTER TYPE "BookingStatus" ADD VALUE 'PENDING_PAYMENT';

CREATE TYPE "OtpPurpose" AS ENUM ('REGISTER', 'LOGIN');

ALTER TABLE "bookings"
ADD COLUMN "razorpayOrderId" TEXT,
ADD COLUMN "razorpayPaymentId" TEXT,
ADD COLUMN "paymentExpiresAt" TIMESTAMP(3),
ADD COLUMN "ticketEmailSentAt" TIMESTAMP(3),
ADD COLUMN "ticketEmailClaimedAt" TIMESTAMP(3);

CREATE UNIQUE INDEX "bookings_razorpayOrderId_key" ON "bookings"("razorpayOrderId");
CREATE UNIQUE INDEX "bookings_razorpayPaymentId_key" ON "bookings"("razorpayPaymentId");
CREATE INDEX "bookings_status_paymentExpiresAt_idx" ON "bookings"("status", "paymentExpiresAt");

CREATE TABLE "email_otp_challenges" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "purpose" "OtpPurpose" NOT NULL,
    "name" TEXT,
    "passwordHash" TEXT,
    "userId" TEXT,
    "otpHash" TEXT NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "consumedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "email_otp_challenges_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "email_otp_challenges_email_purpose_createdAt_idx"
ON "email_otp_challenges"("email", "purpose", "createdAt");
CREATE INDEX "email_otp_challenges_expiresAt_idx"
ON "email_otp_challenges"("expiresAt");
