/**
 * One-time upgrade of a SQLite database created by Prisma 7 to the layout Prisma 8 expects.
 *
 * Prisma 7 declared dates as DATETIME and flags as BOOLEAN; Prisma 8 declares them as TEXT
 * and INTEGER, and `prisma db update` would recreate every table and drop those columns'
 * data to get there. Instead this script:
 *
 *   1. builds a fresh Prisma 8 database next to the old one with `prisma db update`,
 *   2. copies every row across, writing dates in the ISO 8601 form Prisma 8 uses
 *      (Prisma 7 and the Python worker wrote two different forms),
 *   3. keeps the old file as `<db>.prisma7-backup` and moves the new one into its place.
 *
 * The old database is never modified, so a failure leaves it as it was. A database that
 * is missing, empty, or already set up by Prisma 8 is left alone, so this is safe to run
 * on every start.
 */
import { spawnSync } from "node:child_process"
import { existsSync, renameSync, rmSync } from "node:fs"
import { DatabaseSync } from "node:sqlite"
import { fileURLToPath } from "node:url"

const ISO_DATETIME = "%Y-%m-%dT%H:%M:%fZ"

const dbPath = (process.env.DATABASE_URL ?? "").replace(/^file:/, "")
if (!dbPath) {
  console.error("[upgrade-prisma7-db] DATABASE_URL is not set")
  process.exit(1)
}

const quote = name => `"${name.replaceAll('"', '""')}"`
const sidecars = path => [path, `${path}-wal`, `${path}-shm`, `${path}-journal`]

function needsUpgrade() {
  if (!existsSync(dbPath)) return false
  const db = new DatabaseSync(dbPath)
  try {
    const tables = new Set(
      db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all().map(row => row.name)
    )
    if (tables.has("prisma_signatures") || !tables.has("Book")) return false
    // Fold any write-ahead log into the main file so the copy below sees every row.
    db.exec("PRAGMA wal_checkpoint(TRUNCATE)")
    return true
  } finally {
    db.close()
  }
}

function createPrisma8Database(path) {
  for (const file of sidecars(path)) rmSync(file, { force: true })
  const prisma = fileURLToPath(new URL("../node_modules/.bin/prisma", import.meta.url))
  const result = spawnSync(prisma, ["db", "update", "--no-interactive", "--no-advance-ref"], {
    cwd: fileURLToPath(new URL("..", import.meta.url)),
    env: { ...process.env, DATABASE_URL: `file:${path}` },
    stdio: "inherit",
  })
  if (result.status !== 0) {
    throw new Error(`prisma db update failed for the new database (exit ${result.status ?? result.error})`)
  }
}

/** The SELECT expression that turns a Prisma 7 column into its Prisma 8 form. */
function columnExpression(column, legacyType) {
  const ref = quote(column)
  switch (legacyType.toUpperCase()) {
    case "DATETIME":
      return `strftime('${ISO_DATETIME}', ${ref})`
    case "BOOLEAN":
      return `CASE WHEN ${ref} IS NULL THEN NULL WHEN ${ref} IN (1, '1', 'true') THEN 1 ELSE 0 END`
    default:
      return ref
  }
}

function copyRows(newPath) {
  const db = new DatabaseSync(newPath)
  try {
    db.exec("PRAGMA foreign_keys = OFF")
    db.prepare("ATTACH DATABASE ? AS legacy").run(dbPath)
    const tableNames = schema =>
      db
        .prepare(
          `SELECT name FROM ${schema}.sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE 'prisma_%'`
        )
        .all()
        .map(row => row.name)
    const columns = (schema, table) => db.prepare(`PRAGMA ${schema}.table_info(${quote(table)})`).all()

    const legacyTables = new Set(tableNames("legacy"))
    const counts = []

    db.exec("BEGIN")
    try {
      for (const table of tableNames("main")) {
        if (!legacyTables.has(table)) continue
        const legacyTypes = new Map(columns("legacy", table).map(c => [c.name, c.type]))
        const shared = columns("main", table)
          .map(c => c.name)
          .filter(name => legacyTypes.has(name))
        const insert = `INSERT INTO main.${quote(table)} (${shared.map(quote).join(", ")})
          SELECT ${shared.map(name => columnExpression(name, legacyTypes.get(name))).join(", ")}
          FROM legacy.${quote(table)}`
        try {
          db.exec(insert)
        } catch (error) {
          throw new Error(`copying ${table}: ${error.message}`)
        }
        const count = sql => db.prepare(sql).get().n
        const copied = count(`SELECT count(*) AS n FROM main.${quote(table)}`)
        const original = count(`SELECT count(*) AS n FROM legacy.${quote(table)}`)
        if (copied !== original) throw new Error(`${table}: copied ${copied} of ${original} rows`)
        counts.push(`${table} ${copied}`)
      }

      // Keep AUTOINCREMENT counters, so ids of deleted rows are not handed out again.
      const hasSequence = schema =>
        db.prepare(`SELECT 1 FROM ${schema}.sqlite_master WHERE name = 'sqlite_sequence'`).get()
      if (hasSequence("legacy") && hasSequence("main")) {
        db.exec(`UPDATE main.sqlite_sequence SET seq = max(seq, coalesce(
          (SELECT l.seq FROM legacy.sqlite_sequence l WHERE l.name = main.sqlite_sequence.name), 0))`)
      }
      db.exec("COMMIT")
    } catch (error) {
      db.exec("ROLLBACK")
      throw error
    }

    const orphans = db.prepare("PRAGMA main.foreign_key_check").all()
    if (orphans.length > 0) {
      console.warn(`[upgrade-prisma7-db] ${orphans.length} row(s) reference a missing parent row (kept as they were)`)
    }
    console.log(`[upgrade-prisma7-db] Copied rows: ${counts.join(", ")}`)
  } finally {
    db.close()
  }
}

if (!needsUpgrade()) process.exit(0)

console.log(`[upgrade-prisma7-db] Upgrading ${dbPath} from Prisma 7 to Prisma 8`)
const newPath = `${dbPath}.prisma8`
const backupPath = `${dbPath}.prisma7-backup`
if (existsSync(backupPath)) {
  console.error(`[upgrade-prisma7-db] ${backupPath} already exists; move it away and start again`)
  process.exit(1)
}

try {
  createPrisma8Database(newPath)
  copyRows(newPath)
} catch (error) {
  for (const file of sidecars(newPath)) rmSync(file, { force: true })
  console.error(`[upgrade-prisma7-db] Upgrade failed, the database was not changed: ${error.message}`)
  process.exit(1)
}

renameSync(dbPath, backupPath)
for (const file of sidecars(dbPath).slice(1)) rmSync(file, { force: true })
renameSync(newPath, dbPath)
console.log(`[upgrade-prisma7-db] Done. The Prisma 7 database is kept at ${backupPath}`)
