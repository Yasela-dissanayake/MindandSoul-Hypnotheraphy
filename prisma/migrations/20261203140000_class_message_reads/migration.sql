-- CreateTable
CREATE TABLE "ClassMessageRead" (
    "messageId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "readAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ClassMessageRead_pkey" PRIMARY KEY ("messageId","userId")
);

-- CreateIndex
CREATE INDEX "ClassMessageRead_userId_idx" ON "ClassMessageRead"("userId");

-- AddForeignKey
ALTER TABLE "ClassMessageRead" ADD CONSTRAINT "ClassMessageRead_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES "ClassMessage"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClassMessageRead" ADD CONSTRAINT "ClassMessageRead_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

