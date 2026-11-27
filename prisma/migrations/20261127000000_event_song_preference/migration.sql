ALTER TABLE "Activity" ADD COLUMN "askSongPreference" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "UserActivity" ADD COLUMN "songPreference" TEXT;
UPDATE "Activity" SET "askSongPreference" = true WHERE "eventName" IN ('Singing', 'Dancing');
