-- nebutra:destructive Para and Sleptons are retired; drop their tables and enums

-- DropTable
DROP TABLE "para_approvals";

-- DropTable
DROP TABLE "para_runs";

-- DropTable
DROP TABLE "para_threads";

-- DropTable
DROP TABLE "para_workspaces";

-- DropTable
DROP TABLE "para_assets";

-- DropTable
DROP TABLE "para_projects";

-- DropTable
DROP TABLE "sleptons_upvotes";

-- DropTable
DROP TABLE "sleptons_products";

-- DropTable
DROP TABLE "sleptons_connections";

-- DropTable
DROP TABLE "sleptons_resumes";

-- DropTable
DROP TABLE "sleptons_member_profiles";

-- DropEnum
DROP TYPE "ParaApprovalStatus";

-- DropEnum
DROP TYPE "ParaRunStatus";

-- DropEnum
DROP TYPE "ParaAutonomy";

-- DropEnum
DROP TYPE "ParaAssetScope";

-- DropEnum
DROP TYPE "ParaAssetOrigin";

-- DropEnum
DROP TYPE "ParaAssetType";

-- DropEnum
DROP TYPE "ResumeLang";

-- DropEnum
DROP TYPE "ProductStage";

-- DropEnum
DROP TYPE "SleptonsTier";
