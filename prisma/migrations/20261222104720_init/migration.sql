-- CreateTable
CREATE TABLE "Application" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "discordUserId" TEXT NOT NULL,
    "sellerKey" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "ActiveApplication" (
    "discordUserId" TEXT NOT NULL PRIMARY KEY,
    "sellerKey" TEXT NOT NULL,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "LicenseMask" (
    "discordUserId" TEXT NOT NULL,
    "sellerKey" TEXT NOT NULL,
    "mask" TEXT NOT NULL,
    "updatedAt" DATETIME NOT NULL,

    PRIMARY KEY ("discordUserId", "sellerKey")
);

-- CreateIndex
CREATE INDEX "Application_discordUserId_idx" ON "Application"("discordUserId");

-- CreateIndex
CREATE UNIQUE INDEX "Application_discordUserId_sellerKey_key" ON "Application"("discordUserId", "sellerKey");
