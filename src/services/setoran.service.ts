import { api } from "./api";

export interface RiwayatSetoranNasabahItem {
    setoran_id: string;
    nama_petugas: string;
    transaksi_timestamp: string;
    total_item: number;
}

export interface SetoranDetailItem {
    nama_sampah: string;
    satuan: string;
    qty: number;
}

export interface SetoranDetailHeader {
    setoran_id: string;
    nama_petugas: string;
    nama_nasabah: string;
    transaksi_timestamp: string;
    total_item: number;
    status_setoran: string;
    bukti_via_manual: string;
}

export interface SetoranDetail {
    header: SetoranDetailHeader;
    items: SetoranDetailItem[];
}

interface GetSetoranDetailResponse {
    message: string;
    data: SetoranDetail;
}

export interface ItemSetoranAwal {
    sampah_id: string;
    qty: number;
}

export interface SesiSetoranAwal {
    penimbangan_id: string;
    jadwal_id: string;
    tanggal_sesi: string;
    baru_dibuat: boolean;
}

export interface HasilInputSetoranAwal {
    setoran_id: string;
    total_item: number;
}

export const SetoranService = {
    async getDetailSetoran(setoranId: string): Promise<SetoranDetail> {
        const response = await api.get<GetSetoranDetailResponse>(`/setoran/detail/${setoranId}`);
        return response.data.data;
    },

    async getListSetoranNasabah(nasabahId: string): Promise<RiwayatSetoranNasabahItem[]> {
        const response = await api.get<{ message: string; data: RiwayatSetoranNasabahItem[] }>(
            `/setoran/riwayat/${nasabahId}`
        );
        return response.data.data;
    },

    async siapkanSesiSetoranAwal(bankId: string, adminId: string): Promise<SesiSetoranAwal> {
        const response = await api.post<{ message: string; data: SesiSetoranAwal }>(
            `/setoran/awal/sesi/${bankId}`,
            { admin_id: adminId }
        );
        return response.data.data;
    },

    async inputSetoranAwal(
        bankId: string,
        nasabahId: string,
        adminId: string,
        items: ItemSetoranAwal[]
    ): Promise<HasilInputSetoranAwal> {
        const response = await api.post<{ message: string; setoran_id: string; total_item: number }>(
            `/setoran/awal/input/${bankId}/${nasabahId}`,
            { admin_id: adminId, items }
        );
        return { setoran_id: response.data.setoran_id, total_item: response.data.total_item };
    },
};
