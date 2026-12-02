import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import multer from "multer"
import { resolveAuthenticatedCustomerId } from "../../../../../lib/account"
import {
  MAX_VIDEO_SIZE_BYTES,
  ReturnsError,
  sendReturnsError,
  uploadUnboxingVideo,
  verifyReturnOrderOwnership,
} from "../../../../../lib/returns"

const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_VIDEO_SIZE_BYTES },
}).single("file")

function runMulter(req: MedusaRequest, res: MedusaResponse): Promise<void> {
  return new Promise((resolve, reject) => {
    uploadMiddleware(req as never, res as never, (err: unknown) => {
      if (err) {
        const errLike = err as { code?: string }
        if (errLike.code === "LIMIT_FILE_SIZE") {
          reject(
            new ReturnsError(400, "VIDEO_TOO_LARGE", "Ukuran video unboxing maksimal 50MB.")
          )
          return
        }
        reject(
          new ReturnsError(
            400,
            "VIDEO_UPLOAD_PARSE_ERROR",
            "Gagal memproses file video unboxing."
          )
        )
        return
      }
      resolve()
    })
  })
}

/** POST /store/interdispo/returns/upload-video — uploads unboxing video to Garage S3 / static fallback. */
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  try {
    await runMulter(req, res)

    const file = (
      req as unknown as {
        file?: { buffer: Buffer; mimetype: string; size: number; originalname: string }
      }
    ).file
    if (!file) {
      throw new ReturnsError(400, "MISSING_VIDEO_FILE", "File video unboxing wajib diunggah.")
    }

    const body = (req.body ?? {}) as Record<string, unknown>
    const displayId = typeof body.displayId === "string" ? body.displayId : ""
    const guestToken =
      typeof body.token === "string"
        ? body.token
        : typeof body.guestToken === "string"
          ? body.guestToken
          : undefined
    const contact = typeof body.contact === "string" ? body.contact : undefined
    const customerId = resolveAuthenticatedCustomerId(req)

    const order = await verifyReturnOrderOwnership(displayId, {
      customerId,
      guestToken,
      contact,
    })

    const uploaded = await uploadUnboxingVideo({
      buffer: file.buffer,
      mimeType: file.mimetype,
      sizeBytes: file.size,
      displayId: order.displayId,
      originalName: file.originalname,
    })

    res.status(201).json(uploaded)
  } catch (err) {
    sendReturnsError(res, err, "upload-video")
  }
}
