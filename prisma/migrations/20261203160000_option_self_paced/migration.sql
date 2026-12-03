-- AlterTable
ALTER TABLE "SessionOption" ADD COLUMN     "selfPacedId" TEXT;

-- AddForeignKey
ALTER TABLE "SessionOption" ADD CONSTRAINT "SessionOption_selfPacedId_fkey" FOREIGN KEY ("selfPacedId") REFERENCES "LearningPackage"("id") ON DELETE SET NULL ON UPDATE CASCADE;

