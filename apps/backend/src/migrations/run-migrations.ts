import { Client } from "pg"
import * as fs from "fs"
import * as path from "path"
import * as dotenv from "dotenv"

dotenv.config()

async function runCustomMigrations() {
  const connectionString =
    process.env.DIRECT_DATABASE_URL ||
    process.env.DATABASE_URL ||
    "postgres://interdispo:915d9a019bb69333d823a421a85546e4@127.0.0.1:5436/bmhp_ecommerce"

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
