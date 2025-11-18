-- SQL script to update teacher IDs with Clerk user IDs
-- Replace the placeholder IDs with actual Clerk user IDs

-- Example update statements (replace with actual IDs from your Clerk dashboard or custom login):
UPDATE "Teacher" SET id = 'user_34C3nhxsCkhNw8MscKg5UGzv517' WHERE username = 'teacher1';
UPDATE "Teacher" SET id = 'user_2AbCdEfGhIjKlMnOpQrStUvWxYz' WHERE username = 'teacher2';
UPDATE "Teacher" SET id = 'user_3BcDeFgHiJkLmNoPqRsTuVwXyZa' WHERE username = 'teacher3';
UPDATE "Teacher" SET id = 'user_4CdEfGhIjKlMnOpQrStUvWxYzAb' WHERE username = 'teacher4';
UPDATE "Teacher" SET id = 'user_5DeFgHiJkLmNoPqRsTuVwXyZaBc' WHERE username = 'teacher5';
UPDATE "Teacher" SET id = 'user_6EfGhIjKlMnOpQrStUvWxYzAbCd' WHERE username = 'teacher6';
UPDATE "Teacher" SET id = 'user_7FgHiJkLmNoPqRsTuVwXyZaBcDe' WHERE username = 'teacher7';
UPDATE "Teacher" SET id = 'user_8GhIjKlMnOpQrStUvWxYzAbCdEf' WHERE username = 'teacher8';
UPDATE "Teacher" SET id = 'user_9HiJkLmNoPqRsTuVwXyZaBcDeFg' WHERE username = 'teacher9';
UPDATE "Teacher" SET id = 'user_10IjKlMnOpQrStUvWxYzAbCdEfGh' WHERE username = 'teacher10';
UPDATE "Teacher" SET id = 'user_11JkLmNoPqRsTuVwXyZaBcDeFgHi' WHERE username = 'teacher11';
UPDATE "Teacher" SET id = 'user_12KlMnOpQrStUvWxYzAbCdEfGhIj' WHERE username = 'teacher12';

-- Add more update statements as needed for additional teachers

-- Verify the updates:
SELECT id, username, name FROM "Teacher" ORDER BY username;