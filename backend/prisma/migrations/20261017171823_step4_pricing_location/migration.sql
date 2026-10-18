/*
  Warnings:

  - You are about to drop the column `price` on the `Booking` table. All the data in the column will be lost.
  - You are about to drop the column `price` on the `ProviderService` table. All the data in the column will be lost.
  - Added the required column `estimatedPrice` to the `Booking` table without a default value. This is not possible if the table is not empty.
  - Added the required column `startingPrice` to the `ProviderService` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "LocationSource" AS ENUM ('GPS', 'PIN_DROP', 'SEARCH');

-- AlterTable
ALTER TABLE "Address" ADD COLUMN     "locationSource" "LocationSource" NOT NULL DEFAULT 'PIN_DROP';

-- AlterTable
ALTER TABLE "Booking" DROP COLUMN "price",
ADD COLUMN     "estimatedPrice" DECIMAL(10,2) NOT NULL,
ADD COLUMN     "finalAmount" DECIMAL(10,2);

-- AlterTable
ALTER TABLE "ProviderProfile" ADD COLUMN     "locationAccuracyM" INTEGER,
ADD COLUMN     "locationSource" "LocationSource" NOT NULL DEFAULT 'PIN_DROP',
ADD COLUMN     "pincode" TEXT;

-- AlterTable
ALTER TABLE "ProviderService" DROP COLUMN "price",
ADD COLUMN     "startingPrice" DECIMAL(10,2) NOT NULL;
