-- Add issue attachment storage for uploaded report images.
ALTER TABLE "Issue" ADD COLUMN "images" TEXT DEFAULT '[]';
