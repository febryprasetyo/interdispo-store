import * as fs from "fs"
import * as path from "path"
import { Modules } from "@medusajs/framework/utils"
import type { MedusaContainer } from "@medusajs/framework/types"

const MIME_BY_EXT: Record<string, string> = {
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
}

/**
 * Uploads product photos through the configured file module (Garage S3 in production) and
 * returns their public URLs in the same order.
 */
export async function uploadProductImages(
  container: MedusaContainer,
  dir: string,
  fileNames: string[]
): Promise<string[]> {
  const fileModule = container.resolve(Modules.FILE)
  const files = fileNames.map((name) => {
    const mimeType = MIME_BY_EXT[path.extname(name).toLowerCase()]
    if (!mimeType) throw new Error(`Format foto tidak didukung: ${name}`)
    return {
      filename: name,
      mimeType,
      content: fs.readFileSync(path.join(dir, "images", name)).toString("base64"),
      access: "public" as const,
    }
  })
  const uploaded = await fileModule.createFiles(files)
  return uploaded.map((f) => f.url)
}
