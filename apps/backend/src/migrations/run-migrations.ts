import { Client } from "pg"
import * as fs from "fs"
import * as path from "path"
import * as dotenv from "dotenv"
import {
  importAreaDirectory,
  resolveAreaDatasetPath,
} from "../lib/providers/biteship/area-directory-import"

dotenv.config()

async function runCustomMigrations() {
  const connectionString =
    process.env.DIRECT_DATABASE_URL ||
    process.env.DATABASE_URL ||
    "postgres://interdispo@127.0.0.1:5436/interdispo_sandbox"

  console.log("Connecting to PostgreSQL for custom migrations...")
  const client = new Client({ connectionString })
  await client.connect()

  try {
    const sqlFiles = fs
      .readdirSync(__dirname)
      .filter((file) => /^\d+_.+\.sql$/.test(file))
      .sort()

    for (const fileName of sqlFiles) {
      const migrationFilePath = path.join(__dirname, fileName)
      const sql = fs.readFileSync(migrationFilePath, "utf-8")
      console.log(`Executing ${fileName}...`)
      await client.query(sql)
      console.log(`Migration ${fileName} completed successfully!`)
    }

    const datasetPath = resolveAreaDatasetPath(__dirname)
    if (datasetPath) {
      await importAreaDirectory(client, datasetPath)
    } else {
      console.warn("Dataset wilayah (wilayah-kodepos.tsv.gz) tidak ditemukan; impor dilewati.")
    }
  } catch (error) {
    console.error("Failed to run custom migration:", error)
    process.exit(1)
  } finally {
    await client.end()
  }
}

if (require.main === module) {
  runCustomMigrations()
}

export { runCustomMigrations }
