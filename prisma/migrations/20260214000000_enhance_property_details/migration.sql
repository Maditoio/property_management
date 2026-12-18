-- Add enhanced property details fields
ALTER TABLE "properties" ADD COLUMN "streetAddress" TEXT,
ADD COLUMN "city" TEXT,
ADD COLUMN "postalCode" TEXT,
ADD COLUMN "country" TEXT,
ADD COLUMN "yearBuilt" INTEGER,
ADD COLUMN "totalArea" DOUBLE PRECISION,
ADD COLUMN "numberOfFloors" INTEGER,
ADD COLUMN "numberOfBlocks" INTEGER;

-- Add enhanced unit details fields
ALTER TABLE "units" ADD COLUMN "floor" INTEGER,
ADD COLUMN "blockSection" TEXT,
ADD COLUMN "status" TEXT DEFAULT 'available';
