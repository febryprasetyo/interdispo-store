import crypto from "crypto"
import fs from "fs/promises"
import path from "path"
import { DeleteObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3"
import { ALLOWED_VIDEO_MIMES, MAX_VIDEO_SIZE_BYTES, ReturnsError } from "./types"

export interface VideoUploadResult {
  url: string
  mimeType: string
  sizeBytes: number
  storage: "s3" | "local"
}

const MIME_TO_EXT: Record<string, string> = {
  "video/mp4": ".mp4",
  "video/webm": ".webm",
  "video/quicktime": ".mov",
}

function hasGarageS3Config(): boolean {
  return Boolean(
    process.env.GARAGE_S3_ENDPOINT &&
      process.env.GARAGE_S3_ACCESS_KEY &&
      process.env.GARAGE_S3_SECRET_KEY &&
      process.env.GARAGE_S3_BUCKET
  )
}

function sanitizeDisplayId(displayId: string): string {
  return displayId.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 32) || "order"
}

export async function uploadUnboxingVideo(params: {
  buffer: Buffer
  mimeType: string
  sizeBytes: number
  displayId: string
  originalName?: string
}): Promise<VideoUploadResult> {
  const mime = params.mimeType.toLowerCase().trim()
  if (!ALLOWED_VIDEO_MIMES.includes(mime as (typeof ALLOWED_VIDEO_MIMES)[number])) {
    throw new ReturnsError(
      400,
      "INVALID_VIDEO_MIME",
      "Format video tidak didukung. Gunakan MP4, WebM, atau MOV."
    )
  }

  if (params.sizeBytes <= 0 || params.buffer.length === 0) {
    throw new ReturnsError(400, "EMPTY_VIDEO_FILE", "File video unboxing tidak boleh kosong.")
  }

  if (params.sizeBytes > MAX_VIDEO_SIZE_BYTES || params.buffer.length > MAX_VIDEO_SIZE_BYTES) {
    throw new ReturnsError(
      400,
      "VIDEO_TOO_LARGE",
      "Ukuran video unboxing maksimal 50MB."
    )
  }

  const ext = MIME_TO_EXT[mime] ?? ".mp4"
  const safeId = sanitizeDisplayId(params.displayId)
  const fileName = `${safeId}-${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`

  if (hasGarageS3Config()) {
    const endpoint = process.env.GARAGE_S3_ENDPOINT!
    const bucket = process.env.GARAGE_S3_BUCKET!
    const region = process.env.GARAGE_S3_REGION || "garage"
    const key = `returns/${fileName}`

    const client = new S3Client({
      endpoint,
      region,
      credentials: {
        accessKeyId: process.env.GARAGE_S3_ACCESS_KEY!,
        secretAccessKey: process.env.GARAGE_S3_SECRET_KEY!,
      },
      forcePathStyle: true,
    })

    await client.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: params.buffer,
        ContentType: mime,
      })
    )

    const baseUrl = (
      process.env.GARAGE_S3_PUBLIC_URL || `${endpoint}/${bucket}`
    ).replace(/\/+$/, "")

    return {
      url: `${baseUrl}/${key}`,
      mimeType: mime,
      sizeBytes: params.buffer.length,
      storage: "s3",
    }
  }

  // Local static fallback when Garage S3 is not configured (e.g. local dev/test)
  const targetDir = path.resolve(process.cwd(), "static", "returns")
  await fs.mkdir(targetDir, { recursive: true })
  await fs.writeFile(path.join(targetDir, fileName), params.buffer)

  const publicBase = (process.env.APP_PUBLIC_URL || "http://localhost:9000").replace(/\/+$/, "")
  return {
    url: `${publicBase}/static/returns/${fileName}`,
    mimeType: mime,
    sizeBytes: params.buffer.length,
    storage: "local",
  }
}

/**
 * Best-effort removal of return media that this backend stored itself (Garage S3
 * or the local static fallback). URLs that point anywhere else are skipped.
 * Returns how many objects were deleted; failures are counted, never thrown.
 */
export async function deleteStoredReturnMedia(
  urls: string[]
): Promise<{ deleted: number; skipped: number; failed: number }> {
  const result = { deleted: 0, skipped: 0, failed: 0 }
  const s3Base = hasGarageS3Config()
    ? (
        process.env.GARAGE_S3_PUBLIC_URL ||
        `${process.env.GARAGE_S3_ENDPOINT}/${process.env.GARAGE_S3_BUCKET}`
      ).replace(/\/+$/, "") + "/"
    : null
  const localBase =
    (process.env.APP_PUBLIC_URL || "http://localhost:9000").replace(/\/+$/, "") +
    "/static/returns/"
  const client = s3Base
    ? new S3Client({
        endpoint: process.env.GARAGE_S3_ENDPOINT!,
        region: process.env.GARAGE_S3_REGION || "garage",
        credentials: {
          accessKeyId: process.env.GARAGE_S3_ACCESS_KEY!,
          secretAccessKey: process.env.GARAGE_S3_SECRET_KEY!,
        },
        forcePathStyle: true,
      })
    : null

  for (const url of urls) {
    try {
      if (client && s3Base && url.startsWith(s3Base)) {
        const key = url.slice(s3Base.length)
        if (!key.startsWith("returns/") || key.includes("..")) {
          result.skipped++
          continue
        }
        await client.send(
          new DeleteObjectCommand({ Bucket: process.env.GARAGE_S3_BUCKET!, Key: key })
        )
        result.deleted++
      } else if (url.startsWith(localBase)) {
        const fileName = path.basename(url.slice(localBase.length))
        await fs.unlink(path.resolve(process.cwd(), "static", "returns", fileName))
        result.deleted++
      } else {
        result.skipped++
      }
    } catch {
      result.failed++
    }
  }
  return result
}
