/*
  Warnings:

  - Changed floor column from integer to text
  - Made the column `status` on table `units` required. This step will fail if there are existing NULL values in that column.

*/

-- First, ensure all units have a status value
UPDATE "units" SET "status" = 'available' WHERE "status" IS NULL;

-- Add a temporary text column for floor
ALTER TABLE "units" ADD COLUMN "floor_temp" TEXT;

-- Convert existing integer floor values to text format
-- e.g., 0 -> "Ground Floor", 1 -> "Floor 1", 2 -> "Floor 2"
UPDATE "units" 
SET "floor_temp" = CASE 
  WHEN "floor" = 0 THEN 'Ground Floor'
  WHEN "floor" IS NOT NULL THEN 'Floor ' || "floor"::text
  ELSE NULL
END;

-- Drop the old integer floor column
ALTER TABLE "units" DROP COLUMN "floor";

-- Rename the temp column to floor
ALTER TABLE "units" RENAME COLUMN "floor_temp" TO "floor";

-- Make status NOT NULL
ALTER TABLE "units" ALTER COLUMN "status" SET NOT NULL;
