-- CreateTable
CREATE TABLE "IntakeSession" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "messages" TEXT NOT NULL DEFAULT '[]',
    "profile" TEXT NOT NULL DEFAULT '{}',
    "exchangeCount" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'in_progress',
    "firmName" TEXT,
    "prospectEmail" TEXT,
    "pricing" TEXT,
    "summary" TEXT,
    "partnerNotes" TEXT,
    "partnerStatus" TEXT NOT NULL DEFAULT 'new',

    CONSTRAINT "IntakeSession_pkey" PRIMARY KEY ("id")
);
