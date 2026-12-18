-- AlterTable
ALTER TABLE "notifications" ADD COLUMN     "recipientEmailEncrypted" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "recipientPhoneEncrypted" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "properties" ADD COLUMN     "addressEncrypted" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "tenants" ADD COLUMN     "emailEncrypted" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "emailHash" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "fullNameEncrypted" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "fullNameHash" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "idNumberEncrypted" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "idNumberHash" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "passportNoEncrypted" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "passportNoHash" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "phoneEncrypted" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "phoneHash" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "emailEncrypted" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "emailHash" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "phoneEncrypted" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "phoneHash" TEXT NOT NULL DEFAULT '';
