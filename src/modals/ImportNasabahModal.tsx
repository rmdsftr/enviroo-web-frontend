import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import axios from "axios";
import {
    FaCircleXmark,
    FaCloudArrowUp,
    FaDownload,
    FaFileExcel,
    FaTrash,
    FaTriangleExclamation,
} from "react-icons/fa6";
import Button from "../components/button";
import CloseButton from "../components/close-button";
import Dropdown from "../components/dropdown";
import Table, { TableBadge, type ColumnDef } from "../components/table";
import { NasabahService } from "../services/nasabah.service";
import { getApiError } from "../utils/error.utils";
import { formatNominal, formatQty, formatUkuranFile } from "../utils/number.utils";
import type { BarisImportNasabah, LaporanImportNasabah } from "../types/nasabah.type";
import "../styles/manajemen-reward.css";
import "../styles/katalog.css";
import "../styles/table.css";
import "../styles/import-nasabah.css";

const MAX_UKURAN_FILE_IMPORT = 2 * 1024 * 1024;

type LangkahImport = "pilih" | "laporan";

interface ImportNasabahModalProps {
    isOpen: boolean;
    onClose: () => void;
    adminId: string;
    defaultBankId: string;
    bankOptions: { label: string; value: string }[];
    onSuccess: (pesan: string) => void;
}

function laporanDariError(err: unknown): LaporanImportNasabah | null {
    if (!axios.isAxiosError(err)) return null;
    const body = err.response?.data as { data?: { laporan?: LaporanImportNasabah } } | undefined;
    const laporan = body?.data?.laporan;
    if (!laporan || !Array.isArray(laporan.baris)) return null;
    return laporan;
}

const KOLOM_LAPORAN: ColumnDef<BarisImportNasabah>[] = [
    { key: "baris", header: "Baris", width: "64px", align: "center", render: (row) => row.baris },
    {
        key: "status",
        header: "Status",
        width: "104px",
        render: (row) => <TableBadge label={row.status === "ok" ? "Siap" : "Error"} active={row.status === "ok"} />,
    },
    {
        key: "jalur",
        header: "Jalur",
        width: "104px",
        render: (row) => (row.jalur === "user_baru" ? "Akun Baru" : "Akun Lama"),
    },
    {
        key: "id_pengguna",
        header: "ID Pengguna",
        render: (row) => <span className="imp-id-pengguna">{row.id_pengguna || "-"}</span>,
    },
    { key: "nama", header: "Nama", render: (row) => row.nama || "-" },
    { key: "email", header: "Email", render: (row) => row.email || "-" },
    { key: "no_whatsapp", header: "No. WhatsApp", render: (row) => row.no_whatsapp || "-" },
    { key: "no_rekening", header: "No. Rekening", render: (row) => row.no_rekening || "-" },
    {
        key: "saldo_rupiah",
        header: "Saldo Rupiah",
        align: "right",
        render: (row) => formatNominal(row.saldo_rupiah, "Rp"),
    },
    {
        key: "saldo_poin",
        header: "Saldo Poin",
        align: "right",
        render: (row) => formatQty(row.saldo_poin, "poin"),
    },
    {
        key: "pesan",
        header: "Keterangan",
        render: (row) => (row.pesan ? <span className="imp-pesan">{row.pesan}</span> : "-"),
    },
];

export default function ImportNasabahModal({
    isOpen,
    onClose,
    adminId,
    defaultBankId,
    bankOptions,
    onSuccess,
}: ImportNasabahModalProps) {
    const fileRef = useRef<HTMLInputElement>(null);

    const [langkah, setLangkah] = useState<LangkahImport>("pilih");
    const [bankId, setBankId] = useState(defaultBankId);
    const [file, setFile] = useState<File | null>(null);
    const [laporan, setLaporan] = useState<LaporanImportNasabah | null>(null);
    const [hanyaError, setHanyaError] = useState(false);
    const [isMengunduh, setIsMengunduh] = useState(false);
    const [isMemeriksa, setIsMemeriksa] = useState(false);
    const [isMengimport, setIsMengimport] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!isOpen) return;
        setLangkah("pilih");
        setBankId(defaultBankId);
        setFile(null);
        setLaporan(null);
        setHanyaError(false);
        setError(null);
        if (fileRef.current) fileRef.current.value = "";
    }, [isOpen, defaultBankId]);

    if (!isOpen) return null;

    const sibuk = isMemeriksa || isMengimport;

    const tutup = () => {
        if (!sibuk) onClose();
    };

    const pilihFile = (dipilih: File) => {
        setError(null);
        if (!dipilih.name.toLowerCase().endsWith(".xlsx")) {
            setError("File harus berformat .xlsx");
            return;
        }
        if (dipilih.size > MAX_UKURAN_FILE_IMPORT) {
            setError(`Ukuran file maksimal ${formatUkuranFile(MAX_UKURAN_FILE_IMPORT)}.`);
            return;
        }
        setFile(dipilih);
    };

    const handleDownloadTemplate = async () => {
        setError(null);
        setIsMengunduh(true);
        try {
            const blob = await NasabahService.downloadTemplateImport();
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = "template-import-nasabah.xlsx";
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        } catch (err) {
            setError(getApiError(err, "Gagal mengunduh template. Silakan coba lagi."));
        } finally {
            setIsMengunduh(false);
        }
    };

    const handlePeriksa = async () => {
        if (!bankId) {
            setError("Pilih bank sampah tujuan terlebih dahulu.");
            return;
        }
        if (!file) {
            setError("Pilih file Excel terlebih dahulu.");
            return;
        }
        setError(null);
        setIsMemeriksa(true);
        try {
            const res = await NasabahService.previewImportNasabah({
                bank_id: bankId,
                admin_id: adminId,
                file,
            });
            setLaporan(res.data);
            setHanyaError(res.data.error > 0);
            setLangkah("laporan");
        } catch (err) {
            setError(getApiError(err, "Gagal memeriksa file. Silakan coba lagi."));
        } finally {
            setIsMemeriksa(false);
        }
    };

    const handleImport = async () => {
        if (!file || !laporan?.bisa_diimport) return;
        setError(null);
        setIsMengimport(true);
        try {
            const res = await NasabahService.importNasabah({
                bank_id: bankId,
                admin_id: adminId,
                file,
            });
            onSuccess(res.message);
        } catch (err) {
            const laporanBaru = laporanDariError(err);
            if (laporanBaru) {
                setLaporan(laporanBaru);
                setHanyaError(laporanBaru.error > 0);
            }
            setError(getApiError(err, "Gagal mengimport nasabah. Silakan coba lagi."));
        } finally {
            setIsMengimport(false);
        }
    };

    const kembaliKePilih = () => {
        setLangkah("pilih");
        setLaporan(null);
        setError(null);
    };

    const barisTampil = laporan
        ? hanyaError
            ? laporan.baris.filter((baris) => baris.status === "error")
            : laporan.baris
        : [];

    return createPortal(
        <div className="mr-modal-overlay" onClick={tutup}>
            <div className="mr-modal-box imp-modal-box" onClick={(e) => e.stopPropagation()}>
                <div className="mr-modal-header">
                    <div>
                        <h3 className="mr-modal-title">Import Nasabah dari Excel</h3>
                        <p className="mr-modal-sub">
                            {langkah === "pilih"
                                ? "Unggah file .xlsx berisi data nasabah untuk diperiksa dulu"
                                : "Periksa hasil validasi sebelum nasabah benar-benar didaftarkan"}
                        </p>
                    </div>
                    <CloseButton onClick={tutup} disabled={sibuk} />
                </div>

                <div className="imp-body">
                    {error && <div className="mr-form-error">{error}</div>}

                    {langkah === "pilih" ? (
                        <>
                            <div className="imp-template">
                                <div className="imp-template-text">
                                    <strong>Belum punya filenya?</strong>
                                    <span>
                                        Unduh template resminya agar urutan kolom dan format ID Pengguna sudah benar.
                                    </span>
                                </div>
                                <Button
                                    type="button"
                                    color="primary"
                                    variant="outline"
                                    size="small"
                                    icon={<FaDownload />}
                                    onClick={handleDownloadTemplate}
                                    disabled={isMengunduh || sibuk}
                                >
                                    {isMengunduh ? "Mengunduh..." : "Download Template"}
                                </Button>
                            </div>

                            {bankOptions.length > 0 && (
                                <div className="mr-form-field">
                                    <label className="mr-form-label">
                                        Daftarkan ke <span style={{ color: "var(--c-danger)" }}>*</span>
                                    </label>
                                    <Dropdown
                                        options={bankOptions}
                                        value={bankId}
                                        onChange={(e) => setBankId(e.target.value)}
                                        fullWidth
                                        placeholder="Pilih bank sampah tujuan..."
                                        disabled={sibuk}
                                    />
                                    <span className="mr-form-hint">
                                        Semua baris pada file akan didaftarkan ke bank sampah ini.
                                    </span>
                                </div>
                            )}

                            <div className="mr-form-field">
                                <label className="mr-form-label">
                                    File Excel <span style={{ color: "var(--c-danger)" }}>*</span>
                                </label>
                                <div
                                    className={`km-file-area ${file ? "has-file" : ""}`}
                                    onClick={() => !file && !sibuk && fileRef.current?.click()}
                                    style={{ minHeight: file ? "auto" : "140px" }}
                                >
                                    {file ? (
                                        <div className="imp-file-chip">
                                            <div className="imp-file-icon"><FaFileExcel /></div>
                                            <div className="imp-file-meta">
                                                <div className="imp-file-name">{file.name}</div>
                                                <div className="mr-form-hint">{formatUkuranFile(file.size)}</div>
                                            </div>
                                            {!sibuk && (
                                                <button
                                                    type="button"
                                                    className="km-btn-remove"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setFile(null);
                                                        setError(null);
                                                        if (fileRef.current) fileRef.current.value = "";
                                                    }}
                                                >
                                                    <FaTrash /> Hapus
                                                </button>
                                            )}
                                        </div>
                                    ) : (
                                        <div className="km-upload-prompt">
                                            <div className="km-upload-icon"><FaCloudArrowUp /></div>
                                            <div className="km-upload-text">Klik untuk pilih file Excel</div>
                                            <div className="km-upload-hint">XLSX · Maks 2MB · Maks 200 baris</div>
                                        </div>
                                    )}
                                    <input
                                        type="file"
                                        accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                                        ref={fileRef}
                                        onChange={(e) => { if (e.target.files?.[0]) pilihFile(e.target.files[0]); }}
                                        style={{ display: "none" }}
                                    />
                                </div>
                            </div>

                            <div className="imp-banner imp-banner--info">
                                <FaTriangleExclamation />
                                <span>
                                    Nasabah hanya didaftarkan kalau <strong>semua baris lolos validasi</strong>.
                                    Kalau ada satu baris error, tidak ada satu pun nasabah yang masuk.
                                </span>
                            </div>
                        </>
                    ) : (
                        laporan && (
                            <>
                                <div className="imp-summary">
                                    <div className="imp-summary-item">
                                        <span className="imp-summary-angka">{laporan.total}</span>
                                        <span className="imp-summary-label">Total Baris</span>
                                    </div>
                                    <div className="imp-summary-item imp-summary-item--ok">
                                        <span className="imp-summary-angka">{laporan.valid}</span>
                                        <span className="imp-summary-label">Siap Diimport</span>
                                    </div>
                                    <div className="imp-summary-item imp-summary-item--error">
                                        <span className="imp-summary-angka">{laporan.error}</span>
                                        <span className="imp-summary-label">Error</span>
                                    </div>
                                </div>

                                {laporan.bisa_diimport ? (
                                    <div className="imp-banner imp-banner--warning">
                                        <FaTriangleExclamation />
                                        <span>
                                            Setelah import berhasil, <strong>email aktivasi langsung terkirim</strong> ke
                                            semua alamat di file dan tidak bisa ditarik kembali. Pastikan datanya sudah benar.
                                        </span>
                                    </div>
                                ) : (
                                    <div className="imp-banner imp-banner--danger">
                                        <FaCircleXmark />
                                        <span>
                                            {laporan.error} baris masih error. Perbaiki dulu filenya, lalu unggah ulang —
                                            belum ada nasabah yang didaftarkan.
                                        </span>
                                    </div>
                                )}

                                {laporan.error > 0 && (
                                    <label className="imp-toggle">
                                        <input
                                            type="checkbox"
                                            checked={hanyaError}
                                            onChange={(e) => setHanyaError(e.target.checked)}
                                        />
                                        Hanya tampilkan baris error
                                    </label>
                                )}

                                <div className="imp-table-scroll">
                                    <Table<BarisImportNasabah>
                                        columns={KOLOM_LAPORAN}
                                        data={barisTampil}
                                        rowKey={(row) => row.baris}
                                        emptyMessage="Tidak ada baris yang cocok dengan filter."
                                    />
                                </div>
                            </>
                        )
                    )}
                </div>

                <div className="imp-footer">
                    {langkah === "pilih" ? (
                        <>
                            <Button type="button" color="primary" variant="outline" onClick={tutup} disabled={sibuk}>
                                Batal
                            </Button>
                            <Button
                                type="button"
                                color="primary"
                                onClick={handlePeriksa}
                                disabled={sibuk || !file}
                            >
                                {isMemeriksa ? "Memeriksa..." : "Periksa File"}
                            </Button>
                        </>
                    ) : (
                        <>
                            <Button type="button" color="primary" variant="outline" onClick={kembaliKePilih} disabled={sibuk}>
                                Kembali
                            </Button>
                            {laporan?.bisa_diimport ? (
                                <Button type="button" color="primary" onClick={handleImport} disabled={sibuk}>
                                    {isMengimport ? "Mengimport..." : `Import ${laporan.valid} Nasabah`}
                                </Button>
                            ) : (
                                <Button type="button" color="primary" onClick={kembaliKePilih} disabled={sibuk}>
                                    Pilih File Lain
                                </Button>
                            )}
                        </>
                    )}
                </div>
            </div>
        </div>,
        document.body
    );
}
