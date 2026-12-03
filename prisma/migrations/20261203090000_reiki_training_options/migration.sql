-- Reiki Training: group classes (intakes with dates, places, Zoom link and messages to the group),
-- private 1-to-1 classes (a hidden session service per training) and a linked self-paced study pack.

-- AlterTable
ALTER TABLE "ClassDate" ADD COLUMN     "intakeId" TEXT;

-- AlterTable
ALTER TABLE "Course" ADD COLUMN     "privateClasses" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "studyPackId" TEXT;

-- AlterTable
ALTER TABLE "CoursePurchase" ADD COLUMN     "intakeId" TEXT;

-- AlterTable
ALTER TABLE "Enrollment" ADD COLUMN     "intakeId" TEXT;

-- AlterTable
ALTER TABLE "SessionService" ADD COLUMN     "courseId" TEXT;

-- CreateTable
CREATE TABLE "ClassMessage" (
    "id" TEXT NOT NULL,
    "intakeId" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "sentTo" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ClassMessage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ClassIntake" (
    "id" TEXT NOT NULL,
    "courseId" TEXT NOT NULL,
    "seats" INTEGER,
    "note" TEXT,
    "zoomUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ClassIntake_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ClassMessage_intakeId_createdAt_idx" ON "ClassMessage"("intakeId", "createdAt");

-- CreateIndex
CREATE INDEX "ClassIntake_courseId_idx" ON "ClassIntake"("courseId");

-- CreateIndex
CREATE INDEX "ClassDate_intakeId_idx" ON "ClassDate"("intakeId");

-- CreateIndex
CREATE INDEX "ClassDate_startsAt_idx" ON "ClassDate"("startsAt");

-- CreateIndex
CREATE UNIQUE INDEX "SessionService_courseId_key" ON "SessionService"("courseId");

-- AddForeignKey
ALTER TABLE "Course" ADD CONSTRAINT "Course_studyPackId_fkey" FOREIGN KEY ("studyPackId") REFERENCES "LearningPackage"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClassMessage" ADD CONSTRAINT "ClassMessage_intakeId_fkey" FOREIGN KEY ("intakeId") REFERENCES "ClassIntake"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClassIntake" ADD CONSTRAINT "ClassIntake_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "Course"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClassDate" ADD CONSTRAINT "ClassDate_intakeId_fkey" FOREIGN KEY ("intakeId") REFERENCES "ClassIntake"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Enrollment" ADD CONSTRAINT "Enrollment_intakeId_fkey" FOREIGN KEY ("intakeId") REFERENCES "ClassIntake"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CoursePurchase" ADD CONSTRAINT "CoursePurchase_intakeId_fkey" FOREIGN KEY ("intakeId") REFERENCES "ClassIntake"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SessionService" ADD CONSTRAINT "SessionService_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "Course"("id") ON DELETE SET NULL ON UPDATE CASCADE;

