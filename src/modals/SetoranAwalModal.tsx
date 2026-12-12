import { useCallback, useEffect, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { FaBoxOpen, FaPlus, FaTrashCan } from "react-icons/fa6";
import Button from "../components/button";
import CloseButton from "../components/close-button";
import Dropdown from "../components/dropdown";
import Input from "../components/input";
import { KatalogService } from "../services/katalog.service";
import { SetoranService, type ItemSetoranAwal } from "../services/setoran.service";
import type { KatalogSampah } from "../types/katalog.type";
import { getApiError } from "../utils/error.utils";
import { formatDecimalInput, parseDecimalInput } from "../utils/number.utils";
import "../styles/manajemen-reward.css";
import "../styles/katalog.css";
import "../styles/setoran-awal.css";

interface BarisItemSetoran {
    key: number;
    sampah_id: string;
    qty: string;
}

interface SetoranAwalModalProps {
    isOpen: boolean;
    bankId: string;
    nasabahId: string;
    namaNasabah: string;
    adminId: string;
    onClose: () => void;
    onSuccess: (pesan: string) => void;
}

function barisBaru(): BarisItemSetoran {
    return { key: Date.now() + Math.random(), sampah_id: "", qty: "" };
}

const gayaTag = { margin: 0, padding: "4px 10px", fontSize: "12px" };

function BadgeSatuan({ satuan }: { satuan: string }) {
    return (
        <span className="katalog-price-tag" style={{ ...gayaTag, background: "rgba(1,50,54,0.06)", color: "var(--k-dark)" }}>
            {satuan}
        </span>
    );
}

function BadgeReward({ satuan }: { satuan: string }) {
    return (
        <span className="katalog-price-tag price-poin" style={gayaTag}>
            {satuan}
        </span>
    );
}

export default function SetoranAwalModal({
    isOpen,
    bankId,
    nasabahId,
    namaNasabah,
    adminId,
    onClose,
    onSuccess,
}: SetoranAwalModalProps) {
    const [katalog, setKatalog] = useState<KatalogSampah[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [errorMuat, setErrorMuat] = useState<string | null>(null);
    const [baris, setBaris] = useState<BarisItemSetoran[]>([]);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const siapkan = useCallback(async () => {
        setIsLoading(true);
        setErrorMuat(null);
        try {
            const [, katalogRes] = await Promise.all([
                SetoranService.siapkanSesiSetoranAwal(bankId, adminId),
                KatalogService.getKatalogSampahBank(bankId),
            ]);
            setKatalog(Array.isArray(katalogRes.data) ? katalogRes.data : []);
        } catch (err) {
            setErrorMuat(getApiError(err, "Gagal memuat katalog sampah"));
        } finally {
            setIsLoading(false);
        }
    }, [bankId, adminId]);

    useEffect(() => {
        if (!isOpen) return;
        setBaris([barisBaru()]);
        setError(null);
        siapkan();
    }, [isOpen, siapkan]);

    if (!isOpen) return null;

    const cariKatalog = (sampahID: string) => katalog.find((k) => k.sampah_id === sampahID);

    const sampahDipakaiSelain = (indeks: number) =>
        new Set(
            baris
                .filter((_, i) => i !== indeks)
                .map((b) => b.sampah_id)
                .filter(Boolean)
        );

    const badgeKatalog = (k: KatalogSampah) => (
        <>
            <BadgeSatuan satuan={k.satuan} />
            {k.reward?.Satuan && <BadgeReward satuan={k.reward.Satuan} />}
        </>
    );

    const opsiBaris = (indeks: number) => {
        const dipakai = sampahDipakaiSelain(indeks);
        return katalog
            .filter((k) => !dipakai.has(k.sampah_id))
            .map((k) => ({ label: k.nama_sampah, value: k.sampah_id, badges: badgeKatalog(k) }));
    };

    const ubahBaris = (indeks: number, ubahan: Partial<BarisItemSetoran>) => {
        setBaris((prev) => prev.map((b, i) => (i === indeks ? { ...b, ...ubahan } : b)));
        setError(null);
    };

    const hapusBaris = (indeks: number) => {
        setBaris((prev) => (prev.length === 1 ? prev : prev.filter((_, i) => i !== indeks)));
        setError(null);
    };

    const tambahBaris = () => {
        setBaris((prev) => [...prev, barisBaru()]);
        setError(null);
    };

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        const items: ItemSetoranAwal[] = [];
        for (const b of baris) {
            if (!b.sampah_id) {
                setError("Nama sampah di setiap baris wajib dipilih");
                return;
            }
            const qty = parseDecimalInput(b.qty);
            if (qty === null || qty <= 0) {
                setError(`Qty ${cariKatalog(b.sampah_id)?.nama_sampah ?? "sampah"} harus lebih dari 0`);
                return;
            }
            items.push({ sampah_id: b.sampah_id, qty });
        }

        setIsSubmitting(true);
        setError(null);
        try {
            const hasil = await SetoranService.inputSetoranAwal(bankId, nasabahId, adminId, items);
            onSuccess(`Setoran awal ${namaNasabah} tercatat dengan ${hasil.total_item} jenis sampah`);
        } catch (err) {
            setError(getApiError(err, "Gagal menyimpan setoran awal"));
        } finally {
            setIsSubmitting(false);
        }
    };

    const siap = !isLoading && !errorMuat && katalog.length > 0;
    const semuaSampahTerpakai = katalog.length > 0 && baris.length >= katalog.length;

    return createPortal(
        <div className="mr-modal-overlay" onClick={onClose}>
            <div
                className="mr-modal-box mr-modal-box--form sa-modal-box"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="mr-modal-header">
                    <div className="mr-modal-header-left">
                        <div>
                            <h2 className="mr-modal-title">Input Setoran Awal</h2>
                            <p className="mr-modal-sub">
                                Sampah yang sudah disetor <strong>{namaNasabah}</strong> sebelum pakai aplikasi.
                            </p>
                        </div>
                    </div>
                    <CloseButton onClick={onClose} />
                </div>

                <form className="mr-modal-form" onSubmit={handleSubmit} style={{ overflowY: "auto" }}>
                    {errorMuat && <div className="mr-form-error">{errorMuat}</div>}
                    {error && <div className="mr-form-error">{error}</div>}

                    {isLoading && (
                        <div className="mr-picker-loading">
                            {[1, 2].map((i) => (
                                <div key={i} className="mr-picker-skeleton" />
                            ))}
                        </div>
                    )}

                    {!isLoading && !errorMuat && katalog.length === 0 && (
                        <div className="mr-picker-empty">
                            <div className="mr-picker-empty-icon">
                                <FaBoxOpen />
                            </div>
                            <h3>Belum ada katalog sampah</h3>
                            <p>Katalog sampah bank ini masih kosong, jadi setoran awal belum bisa dicatat.</p>
                        </div>
                    )}

                    {siap && (
                        <>
                            <div className="sa-rows">
                                {baris.map((b, i) => {
                                    const dipilih = cariKatalog(b.sampah_id);
                                    return (
                                        <div className="sa-row" key={b.key}>
                                            <div className="mr-form-field">
                                                <label className="mr-form-label">
                                                    Nama Sampah <span style={{ color: "var(--c-danger)" }}>*</span>
                                                </label>
                                                <Dropdown
                                                    options={opsiBaris(i)}
                                                    value={b.sampah_id}
                                                    onChange={(e) => ubahBaris(i, { sampah_id: e.target.value })}
                                                    fullWidth
                                                />
                                            </div>
                                            <div className="mr-form-field">
                                                <label className="mr-form-label">
                                                    Qty <span style={{ color: "var(--c-danger)" }}>*</span>
                                                </label>
                                                <Input
                                                    className="mr-input-override"
                                                    type="text"
                                                    inputMode="decimal"
                                                    placeholder="Contoh: 10"
                                                    value={b.qty}
                                                    onChange={(e) => ubahBaris(i, { qty: formatDecimalInput(e.target.value) })}
                                                    iconRight={
                                                        dipilih ? <BadgeSatuan satuan={dipilih.satuan} /> : undefined
                                                    }
                                                    fullWidth
                                                />
                                            </div>
                                            <button
                                                type="button"
                                                className="sa-hapus"
                                                onClick={() => hapusBaris(i)}
                                                disabled={baris.length === 1}
                                                title={baris.length === 1 ? "Minimal satu jenis sampah" : "Hapus baris"}
                                            >
                                                <FaTrashCan />
                                            </button>
                                        </div>
                                    );
                                })}
                            </div>

                            <button
                                type="button"
                                className="sa-tambah"
                                onClick={tambahBaris}
                                disabled={semuaSampahTerpakai}
                            >
                                <FaPlus />
                                <span>Tambah Sampah</span>
                            </button>
                        </>
                    )}

                    <div className="mr-modal-actions">
                        <Button type="button" variant="outline" color="primary" onClick={onClose} disabled={isSubmitting}>
                            Batal
                        </Button>
                        <Button type="submit" color="primary" disabled={isSubmitting || !siap}>
                            {isSubmitting ? "Menyimpan..." : "Simpan Setoran Awal"}
                        </Button>
                    </div>
                </form>
            </div>
        </div>,
        document.body
    );
}
