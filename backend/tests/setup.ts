process.env["JWT_SECRET"] ??= "test-jwt-secret";
process.env["DATABASE_URL"] ??=
  "postgresql://postgres:postgres@localhost:5432/postgres";
