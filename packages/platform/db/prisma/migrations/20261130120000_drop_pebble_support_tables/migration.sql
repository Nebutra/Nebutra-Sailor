-- nebutra:destructive Pebble is retired; drop its anonymous desktop diagnostic and feedback tables and enums

-- DropTable
DROP TABLE "pebble_diagnostic_tickets";

-- DropTable
DROP TABLE "pebble_feedback";

-- DropEnum
DROP TYPE "PebbleDiagnosticStatus";

-- DropEnum
DROP TYPE "PebbleFeedbackKind";
