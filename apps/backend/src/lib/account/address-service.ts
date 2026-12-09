import crypto from "crypto"
import type { CustomerAddressRecord } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { getPgPool } from "../db"
import { AccountError, type AddressUpsertInput } from "./types"

interface CustomerAddressRow {
  id: string
  customer_id: string
  address_name: string | null
  is_default_shipping: boolean
  first_name: string | null
  last_name: string | null
  address_1: string | null
  address_2: string | null
  city: string | null
  province: string | null
  postal_code: string | null
  phone: string | null
  metadata: Record<string, unknown> | null
}

function splitRecipientName(
  recipientName: string | undefined,
  firstNameInput: string | undefined,
  lastNameInput: string | undefined
): { firstName: string; lastName: string | null } {
  if (firstNameInput !== undefined) {
    return {
      firstName: firstNameInput.trim(),
      lastName: lastNameInput?.trim() || null,
    }
  }
  const parts = (recipientName ?? "").trim().split(/\s+/).filter(Boolean)
  return {
    firstName: parts[0] ?? "",
    lastName: parts.slice(1).join(" ") || null,
  }
}

function parseCoordinate(value: unknown, min: number, max: number): number | null {
  if (typeof value !== "number" || !Number.isFinite(value)) return null
  if (value < min || value > max) return null
  return Number(value.toFixed(6))
}

function mapAddressRow(row: CustomerAddressRow): CustomerAddressRecord {
  const meta = row.metadata ?? {}
  const areaId =
    typeof meta.area_id === "string"
      ? meta.area_id
      : typeof meta.areaId === "string"
        ? meta.areaId
        : null
  const district =
    row.address_2 || (typeof meta.district === "string" ? meta.district : null)
  const label =
    row.address_name || (typeof meta.label === "string" ? meta.label : "Alamat Utama")
  const pinpointNote =
    typeof meta.pinpoint_note === "string" ? meta.pinpoint_note : null
  const latitude = parseCoordinate(meta.latitude, -90, 90)
  const longitude = parseCoordinate(meta.longitude, -180, 180)
  const recipientName = [row.first_name, row.last_name].filter(Boolean).join(" ").trim()

  return {
    id: row.id,
    label,
    recipient_name: recipientName,
    phone: row.phone ?? "",
    street_address: row.address_1 ?? "",
    area_id: areaId,
    district,
    city: row.city ?? "",
    province: row.province ?? "",
    postal_code: row.postal_code ?? "",
    pinpoint_note: pinpointNote,
    latitude,
    longitude,
    is_default: Boolean(row.is_default_shipping),
  }
}

export async function listCustomerAddresses(
  customerId: string
): Promise<CustomerAddressRecord[]> {
  const pool = getPgPool()
  const res = await pool.query<CustomerAddressRow>(
    `SELECT id, customer_id, address_name, is_default_shipping, first_name, last_name,
            address_1, address_2, city, province, postal_code, phone, metadata
     FROM customer_address
     WHERE customer_id = $1 AND deleted_at IS NULL
     ORDER BY is_default_shipping DESC, created_at DESC`,
    [customerId]
  )
  return res.rows.map(mapAddressRow)
}

export async function createCustomerAddress(
  customerId: string,
  input: AddressUpsertInput
): Promise<{ address: CustomerAddressRecord; addresses: CustomerAddressRecord[] }> {
  const street = (input.street_address ?? input.address_1 ?? "").trim()
  const city = (input.city ?? "").trim()
  const province = (input.province ?? "").trim()
  const postalCode = (input.postal_code ?? "").trim()
  const phone = (input.phone ?? "").trim()
  const { firstName, lastName } = splitRecipientName(
    input.recipient_name,
    input.first_name,
    input.last_name
  )

  if (!street || !city || !postalCode || !phone || !firstName) {
    throw new AccountError(
      400,
      "INVALID_ADDRESS",
      "Nama penerima, telepon, alamat lengkap, kota, dan kode pos wajib diisi."
    )
  }

  const label = (input.label ?? "Alamat").trim() || "Alamat"
  const areaId = input.area_id ?? input.areaId ?? null
  const district = input.district?.trim() || null
  const pinpointNote = input.pinpoint_note?.trim() || null
  const id = `caddr_${crypto.randomBytes(10).toString("hex")}`

  const pool = getPgPool()
  const client = await pool.connect()
  try {
    await client.query("BEGIN")
    const countRes = await client.query<{ cnt: string }>(
      `SELECT COUNT(*)::text AS cnt FROM customer_address WHERE customer_id = $1 AND deleted_at IS NULL`,
      [customerId]
    )
    const isFirst = Number(countRes.rows[0]?.cnt ?? 0) === 0
    const isDefault = Boolean(input.is_default ?? input.is_default_shipping ?? isFirst)

    if (isDefault) {
      await client.query(
        `UPDATE customer_address
         SET is_default_shipping = FALSE, updated_at = NOW()
         WHERE customer_id = $1 AND deleted_at IS NULL AND is_default_shipping = TRUE`,
        [customerId]
      )
    }

    const meta = {
      label,
      area_id: areaId,
      district,
      pinpoint_note: pinpointNote,
      latitude: parseCoordinate(input.latitude, -90, 90),
      longitude: parseCoordinate(input.longitude, -180, 180),
    }

    const ins = await client.query<CustomerAddressRow>(
      `INSERT INTO customer_address (
         id, customer_id, address_name, is_default_shipping, is_default_billing,
         first_name, last_name, address_1, address_2, city, country_code,
         province, postal_code, phone, metadata
       ) VALUES ($1, $2, $3, $4, FALSE, $5, $6, $7, $8, $9, 'id', $10, $11, $12, $13::jsonb)
       RETURNING id, customer_id, address_name, is_default_shipping, first_name, last_name,
                 address_1, address_2, city, province, postal_code, phone, metadata`,
      [
        id,
        customerId,
        label,
        isDefault,
        firstName,
        lastName,
        street,
        district,
        city,
        province || null,
        postalCode,
        phone,
        JSON.stringify(meta),
      ]
    )

    await client.query("COMMIT")
    const addresses = await listCustomerAddresses(customerId)
    return { address: mapAddressRow(ins.rows[0]), addresses }
  } catch (err) {
    await client.query("ROLLBACK")
    throw err
  } finally {
    client.release()
  }
}

export async function updateCustomerAddress(
  customerId: string,
  addressId: string,
  input: AddressUpsertInput
): Promise<{ address: CustomerAddressRecord; addresses: CustomerAddressRecord[] }> {
  const pool = getPgPool()
  const client = await pool.connect()
  try {
    await client.query("BEGIN")
    const existingRes = await client.query<CustomerAddressRow>(
      `SELECT id, customer_id, address_name, is_default_shipping, first_name, last_name,
              address_1, address_2, city, province, postal_code, phone, metadata
       FROM customer_address
       WHERE id = $1 AND customer_id = $2 AND deleted_at IS NULL
       LIMIT 1`,
      [addressId, customerId]
    )
    const existing = existingRes.rows[0]
    if (!existing) {
      throw new AccountError(404, "ADDRESS_NOT_FOUND", "Alamat tidak ditemukan.")
    }

    const existingMeta = existing.metadata ?? {}
    const nextIsDefault =
      input.is_default !== undefined
        ? Boolean(input.is_default)
        : input.is_default_shipping !== undefined
          ? Boolean(input.is_default_shipping)
          : existing.is_default_shipping

    if (nextIsDefault && !existing.is_default_shipping) {
      await client.query(
        `UPDATE customer_address
         SET is_default_shipping = FALSE, updated_at = NOW()
         WHERE customer_id = $1 AND deleted_at IS NULL AND is_default_shipping = TRUE`,
        [customerId]
      )
    }

    let nextFirstName = existing.first_name
    let nextLastName = existing.last_name
    if (input.recipient_name !== undefined || input.first_name !== undefined) {
      const split = splitRecipientName(input.recipient_name, input.first_name, input.last_name)
      nextFirstName = split.firstName || existing.first_name
      nextLastName = split.lastName
    }

    const nextLabel = input.label !== undefined ? input.label.trim() || "Alamat" : existing.address_name
    const nextStreet =
      input.street_address !== undefined
        ? input.street_address.trim()
        : input.address_1 !== undefined
          ? input.address_1.trim()
          : existing.address_1
    const nextDistrict =
      input.district !== undefined ? input.district?.trim() || null : existing.address_2
    const nextAreaId =
      input.area_id !== undefined
        ? input.area_id
        : input.areaId !== undefined
          ? input.areaId
          : (existingMeta.area_id ?? null)
    const nextPinpoint =
      input.pinpoint_note !== undefined
        ? input.pinpoint_note?.trim() || null
        : (existingMeta.pinpoint_note ?? null)
    const nextLatitude =
      input.latitude !== undefined
        ? parseCoordinate(input.latitude, -90, 90)
        : parseCoordinate(existingMeta.latitude, -90, 90)
    const nextLongitude =
      input.longitude !== undefined
        ? parseCoordinate(input.longitude, -180, 180)
        : parseCoordinate(existingMeta.longitude, -180, 180)

    const nextMeta = {
      ...existingMeta,
      label: nextLabel,
      area_id: nextAreaId,
      district: nextDistrict,
      pinpoint_note: nextPinpoint,
      latitude: nextLatitude,
      longitude: nextLongitude,
    }

    const upd = await client.query<CustomerAddressRow>(
      `UPDATE customer_address
       SET address_name = $3,
           is_default_shipping = $4,
           first_name = $5,
           last_name = $6,
           address_1 = $7,
           address_2 = $8,
           city = $9,
           province = $10,
           postal_code = $11,
           phone = $12,
           metadata = $13::jsonb,
           updated_at = NOW()
       WHERE id = $1 AND customer_id = $2 AND deleted_at IS NULL
       RETURNING id, customer_id, address_name, is_default_shipping, first_name, last_name,
                 address_1, address_2, city, province, postal_code, phone, metadata`,
      [
        addressId,
        customerId,
        nextLabel,
        nextIsDefault,
        nextFirstName,
        nextLastName,
        nextStreet,
        nextDistrict,
        input.city !== undefined ? input.city.trim() : existing.city,
        input.province !== undefined ? input.province.trim() || null : existing.province,
        input.postal_code !== undefined ? input.postal_code.trim() : existing.postal_code,
        input.phone !== undefined ? input.phone.trim() : existing.phone,
        JSON.stringify(nextMeta),
      ]
    )

    await client.query("COMMIT")
    const addresses = await listCustomerAddresses(customerId)
    return { address: mapAddressRow(upd.rows[0]), addresses }
  } catch (err) {
    await client.query("ROLLBACK")
    throw err
  } finally {
    client.release()
  }
}

export async function deleteCustomerAddress(
  customerId: string,
  addressId: string
): Promise<{ deleted: true; id: string; addresses: CustomerAddressRecord[] }> {
  const pool = getPgPool()
  const res = await pool.query(
    `UPDATE customer_address
     SET deleted_at = NOW(), is_default_shipping = FALSE, updated_at = NOW()
     WHERE id = $1 AND customer_id = $2 AND deleted_at IS NULL
     RETURNING id`,
    [addressId, customerId]
  )
  if (res.rowCount === 0) {
    throw new AccountError(404, "ADDRESS_NOT_FOUND", "Alamat tidak ditemukan.")
  }
  const addresses = await listCustomerAddresses(customerId)
  return { deleted: true, id: addressId, addresses }
}
