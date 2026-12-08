-- CreateEnum
CREATE TYPE "OrnamentKind" AS ENUM ('SVG', 'IMAGE');

-- CreateTable
CREATE TABLE "Ornament" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'motif',
    "kind" "OrnamentKind" NOT NULL,
    "recolorable" BOOLEAN NOT NULL DEFAULT true,
    "viewBox" TEXT,
    "nodes" JSONB,
    "imageKey" TEXT,
    "width" INTEGER,
    "height" INTEGER,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Ornament_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Ornament_key_key" ON "Ornament"("key");

-- CreateIndex
CREATE INDEX "Ornament_isActive_idx" ON "Ornament"("isActive");
