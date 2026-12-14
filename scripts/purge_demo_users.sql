-- Delete demo accounts created by /api/demo (clerk_id prefix "demo_") older than 7 days.
-- Children are removed explicitly, in dependency order, so the purge does not rely on
-- foreign key cascades being enabled on the connection.
--
-- Run with: pnpm run db:purge-demo        (remote)
--           pnpm run db:purge-demo:local  (local)

DELETE FROM cycle_metric_values
WHERE cycle_id IN (
  SELECT c.id FROM cycles c
  JOIN exercises e ON c.exercise_id = e.id
  JOIN users u ON e.user_id = u.id
  WHERE u.clerk_id LIKE 'demo\_%' ESCAPE '\'
    AND u.created_at < STRFTIME('%Y-%m-%dT%H:%M:%fZ', 'now', '-7 days')
);

DELETE FROM sets
WHERE cycle_id IN (
  SELECT c.id FROM cycles c
  JOIN exercises e ON c.exercise_id = e.id
  JOIN users u ON e.user_id = u.id
  WHERE u.clerk_id LIKE 'demo\_%' ESCAPE '\'
    AND u.created_at < STRFTIME('%Y-%m-%dT%H:%M:%fZ', 'now', '-7 days')
);

DELETE FROM cycles
WHERE exercise_id IN (
  SELECT e.id FROM exercises e
  JOIN users u ON e.user_id = u.id
  WHERE u.clerk_id LIKE 'demo\_%' ESCAPE '\'
    AND u.created_at < STRFTIME('%Y-%m-%dT%H:%M:%fZ', 'now', '-7 days')
);

DELETE FROM exercise_metrics
WHERE exercise_id IN (
  SELECT e.id FROM exercises e
  JOIN users u ON e.user_id = u.id
  WHERE u.clerk_id LIKE 'demo\_%' ESCAPE '\'
    AND u.created_at < STRFTIME('%Y-%m-%dT%H:%M:%fZ', 'now', '-7 days')
);

DELETE FROM exercises
WHERE user_id IN (
  SELECT id FROM users
  WHERE clerk_id LIKE 'demo\_%' ESCAPE '\'
    AND created_at < STRFTIME('%Y-%m-%dT%H:%M:%fZ', 'now', '-7 days')
);

DELETE FROM user_settings
WHERE user_id IN (
  SELECT id FROM users
  WHERE clerk_id LIKE 'demo\_%' ESCAPE '\'
    AND created_at < STRFTIME('%Y-%m-%dT%H:%M:%fZ', 'now', '-7 days')
);

DELETE FROM users
WHERE clerk_id LIKE 'demo\_%' ESCAPE '\'
  AND created_at < STRFTIME('%Y-%m-%dT%H:%M:%fZ', 'now', '-7 days');
