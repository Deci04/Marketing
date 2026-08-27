-- CreateTable
CREATE TABLE "DebateTopic" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "extractedAt" TIMESTAMP(3),

    CONSTRAINT "DebateTopic_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "DebateTopic_workspaceId_extractedAt_idx" ON "DebateTopic"("workspaceId", "extractedAt");

-- AddForeignKey
ALTER TABLE "DebateTopic" ADD CONSTRAINT "DebateTopic_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;
