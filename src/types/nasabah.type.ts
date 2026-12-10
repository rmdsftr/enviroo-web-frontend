export interface NasabahAfiliasi {
    BankID: string;
    NamaBank: string;
}

export interface GetNasabahAfiliasiResponse {
    message: string;
    data: NasabahAfiliasi[];
}

export interface NewNasabah {
    user_id: string;
    nama: string;
    email: string;
    no_whatsapp: string;
    bank_id: string;
    admin_id: string;
    no_rekening?: string;
    saldo_rupiah?: number;
    saldo_poin?: number;
}

export interface AddNasabahOldUserPayload {
    user_id: string;
    bank_id: string;
    admin_id: string;
    no_rekening?: string;
    saldo_rupiah?: number;
    saldo_poin?: number;
}

export interface NasabahListData {
    nasabah_id: string;
    nama_nasabah: string;
    foto: string;
    bank_sampah_pusat: string;
    bank_sampah_unit: string;
    status_nasabah: string;
}

export interface GetNasabahResponse {
    message: string;
    data: NasabahListData[];
}

export interface NasabahBankSampah {
    nasabah_id: string;
    nama_nasabah: string;
    foto: string;
    nik: string;
    email: string;
    bank_sampah_pusat: string;
    bank_sampah_unit: string;
    status_nasabah: string;
}

export type StatusBarisImport = "ok" | "error";

export type JalurImportNasabah = "user_baru" | "user_lama";

export interface BarisImportNasabah {
    baris: number;
    status: StatusBarisImport;
    jalur: JalurImportNasabah;
    id_pengguna: string;
    nama: string;
    email: string;
    no_whatsapp: string;
    no_rekening: string;
    saldo_rupiah: number;
    saldo_poin: number;
    pesan?: string;
}

export interface LaporanImportNasabah {
    total: number;
    valid: number;
    error: number;
    bisa_diimport: boolean;
    baris: BarisImportNasabah[];
}

export interface HasilImportNasabah {
    total: number;
    berhasil: number;
    nasabah_id: string[];
}

export interface PreviewImportNasabahResponse {
    message: string;
    data: LaporanImportNasabah;
}

export interface ImportNasabahResponse {
    message: string;
    data: HasilImportNasabah;
}

export interface ImportNasabahPayload {
    bank_id: string;
    admin_id: string;
    file: File;
}
