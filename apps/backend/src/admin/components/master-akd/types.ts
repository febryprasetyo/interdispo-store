export interface MasterAkdRecord {
  id: string
  nomor_izin: string
  jenis: "AKD" | "AKL"
  nama_produk: string
  masa_berlaku: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface MasterAkdFormState {
  nomor_izin: string
  jenis: "AKD" | "AKL"
  nama_produk: string
  masa_berlaku: string
  is_active: boolean
}

export type MasterAkdJenisFilter = "ALL" | "AKD" | "AKL"

export type MasterAkdStatusFilter = "ALL" | "ACTIVE" | "INACTIVE"

export interface MasterAkdStats {
  total: number
  akd: number
  akl: number
  active: number
}

export interface MasterAkdNotice {
  type: "success" | "error"
  text: string
}

export const MASTER_AKD_PAGE_SIZE = 20

export const EMPTY_MASTER_AKD_FORM: MasterAkdFormState = {
  nomor_izin: "",
  jenis: "AKD",
  nama_produk: "",
  masa_berlaku: "",
  is_active: true,
}
