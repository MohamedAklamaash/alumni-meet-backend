ALTER TABLE "Profile" ALTER COLUMN "password" DROP NOT NULL;
ALTER TABLE "User" ADD COLUMN "keycloakId" TEXT;
CREATE UNIQUE INDEX "User_keycloakId_key" ON "User"("keycloakId");
