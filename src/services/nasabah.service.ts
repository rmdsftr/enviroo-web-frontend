import { api } from "./api";
import type {
    GetNasabahAfiliasiResponse,
    NewNasabah,
    AddNasabahOldUserPayload,
    ImportNasabahPayload,
    PreviewImportNasabahResponse,
    ImportNasabahResponse,
} from "../types/nasabah.type";

const TIMEOUT_PREVIEW_IMPORT = 60000;
const TIMEOUT_IMPORT = 180000;
const TIMEOUT_TEMPLATE = 30000;

function bodyImportNasabah(payload: ImportNasabahPayload): FormData {
    const formData = new FormData();
    formData.append("bank_id", payload.bank_id);
    formData.append("admin_id", payload.admin_id);
    formData.append("file", payload.file);
    return formData;
}

export const NasabahService = {
    async getAfiliasi(): Promise<GetNasabahAfiliasiResponse> {
        const response = await api.get<GetNasabahAfiliasiResponse>("/nasabah/get-afiliasi");
        return response.data;
    },

    async createNasabah(data: NewNasabah) {
        const response = await api.post("/nasabah/add-nasabah", data);
        return response.data;
    },

    async createNasabahFromOldUser(data: AddNasabahOldUserPayload) {
        const response = await api.post("/nasabah/add-nasabah-from-old-user", data);
        return response.data;
    },

    async deleteNasabah(nasabah_id:string): Promise<any>{
        const response = await api.delete(`/nasabah/${nasabah_id}`);
        return response.data;
    },

    async downloadTemplateImport(): Promise<Blob> {
        const response = await api.get("/nasabah/template-import", {
            responseType: "blob",
            timeout: TIMEOUT_TEMPLATE,
        });
        return response.data;
    },

    async previewImportNasabah(payload: ImportNasabahPayload): Promise<PreviewImportNasabahResponse> {
        const response = await api.post<PreviewImportNasabahResponse>(
            "/nasabah/import-excel/preview",
            bodyImportNasabah(payload),
            {
                headers: { "Content-Type": "multipart/form-data" },
                timeout: TIMEOUT_PREVIEW_IMPORT,
            }
        );
        return response.data;
    },

    async importNasabah(payload: ImportNasabahPayload): Promise<ImportNasabahResponse> {
        const response = await api.post<ImportNasabahResponse>(
            "/nasabah/import-excel",
            bodyImportNasabah(payload),
            {
                headers: { "Content-Type": "multipart/form-data" },
                timeout: TIMEOUT_IMPORT,
            }
        );
        return response.data;
    },
};
