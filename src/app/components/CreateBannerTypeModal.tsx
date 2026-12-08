import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './ui/dialog';
import { BannerTypeCarousel, CarouselItem } from './BannerTypeCarousel';
import type { BannerFormData } from './create-banner/types';
import { useMenuVisibility } from '../../context/MenuVisibilityContext';
import { useAccess } from '../../context/AccessContext';

export type CreateType = 'promo' | 'entry-point' | 'dlp' | 'ttd';

interface CreateBannerTypeModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSelectType: (type: CreateType) => void;
    /** Real published examples (buildCreateExamples); without them each card shows a dummy preview */
    examples?: CreateExamples;
}

export type CreateExamples = { promo: CarouselItem[]; entry: CarouselItem[]; dlp: string[]; ttd: string[] };

// TTD Promo Asset card: these published projects (matched by name), in this order
const TTD_SHOWCASE = ['ancol', 'sea life', 'uss & sgo bts firework'];

/** Previews for the "Create New" modal from the published banners (Home and the Drafts header share it). */
export function buildCreateExamples(banners: any[]): CreateExamples {
    const published = (category: string) => banners
        .filter((b) => b.category === category && b.status === 'published')
        .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
    const asCarousel = (list: any[]) => list.filter((b) => b.form_data).slice(0, 5)
        .map((b) => ({ formData: b.form_data as BannerFormData, imageUrl: b.imageUrl }));
    const ttd = published('TTD Promo Asset');
    const showcase = TTD_SHOWCASE
        .map((name) => ttd.find((b) => (b.name || '').toLowerCase().includes(name) && b.imageUrl)?.imageUrl)
        .filter(Boolean) as string[];
    return {
        promo: asCarousel(published('Promo Banner')),
        entry: asCarousel(published('Product Entry Point')),
        dlp: published('DLP Assets').map((b) => b.imageUrl).filter(Boolean).slice(0, 3),
        // Fall back to the latest TTD projects if the showcase ones are gone
        ttd: showcase.length ? showcase : ttd.map((b) => b.imageUrl).filter(Boolean).slice(0, 3),
    };
}

/** Thumbnails that rotate every 3s with dots (same feel as BannerTypeCarousel), for the project types. */
function ImageRotator({ images, alt }: { images: string[]; alt: string }) {
    const [index, setIndex] = useState(0);
    useEffect(() => {
        if (images.length < 2) return;
        const t = window.setInterval(() => setIndex((i) => (i + 1) % images.length), 3000);
        return () => window.clearInterval(t);
    }, [images.length]);
    return (
        <div className="relative w-full h-[160px] bg-gradient-to-br from-gray-50 to-gray-100 overflow-hidden">
            {images.map((src, i) => (
                <img key={src} src={src} alt={alt} className={`absolute inset-0 w-full h-full object-contain transition-opacity duration-500 ${i === index ? 'opacity-100' : 'opacity-0'}`} />
            ))}
            {images.length > 1 && (
                <div className="absolute bottom-[8px] w-full flex justify-center gap-[6px]">
                    {images.map((_, i) => (
                        <span key={i} className={`h-[6px] rounded-full transition-all ${i === index ? 'w-[18px] bg-white' : 'w-[6px] bg-white/60'}`} />
                    ))}
                </div>
            )}
        </div>
    );
}

/** Route for each type (shared by the Drafts header button and Home). */
export const CREATE_TYPE_PATH: Record<CreateType, string> = {
    promo: '/banners/promo-banner/create',
    'entry-point': '/banners/product-entry-point/create',
    dlp: '/banners/dlp-assets/create',
    ttd: '/banners/ttd-promo-asset/create',
};

// Dummy previews for the project types, used when there is no published example yet
function TtdDummy() {
    return (
        <div className="w-full h-[160px] bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center gap-[10px] overflow-hidden">
            {/* 2:1 banner */}
            <div className="relative w-[200px] h-[100px] rounded-[8px] overflow-hidden bg-gradient-to-r from-black via-[#1f2a44] to-[#a9b3d6] p-[10px] flex flex-col justify-center shadow-sm">
                <span className="text-[11px] font-bold text-[#FFD400] leading-tight">Headline Goes Here</span>
                <div className="mt-[4px] flex items-end gap-[4px]">
                    <span className="text-[7px] leading-[8px] text-white"><span className="text-[#FFD400] font-bold">Start</span><br />from</span>
                    <span className="text-[28px] font-extrabold text-white leading-none">50</span>
                    <span className="mb-[2px] w-[11px] h-[11px] rounded-full bg-[#FFD400] text-[7px] font-bold flex items-center justify-center">k</span>
                </div>
                <span className="absolute top-[8px] right-[8px] w-[26px] h-[10px] rounded-full bg-white/80" />
            </div>
            {/* the rest of the set: 3:1, 5:1 and the brand icon */}
            <div className="flex flex-col gap-[6px]">
                <div className="w-[66px] h-[22px] rounded-[4px] bg-gradient-to-r from-black to-[#a9b3d6]" />
                <div className="w-[66px] h-[13px] rounded-[3px] bg-gradient-to-r from-black to-[#a9b3d6]" />
                <div className="w-[26px] h-[26px] rounded-[6px] bg-[#FFD400] flex items-center justify-center text-[9px] font-bold text-[#303135]">To Do</div>
            </div>
        </div>
    );
}

function DlpDummy() {
    return (
        <div className="w-full h-[160px] bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center gap-[10px] overflow-hidden">
            {/* portrait header */}
            <div className="w-[96px] h-[128px] rounded-[8px] overflow-hidden bg-gradient-to-b from-[#f0a07a] via-[#8b5fa8] to-[#2e2a5a] p-[8px] flex flex-col justify-end items-center text-center shadow-sm">
                <span className="text-[9px] font-bold text-white leading-tight">Exciting Getaway!</span>
                <div className="mt-[2px] flex items-end gap-[2px]">
                    <span className="text-[22px] font-extrabold text-white leading-none">50</span>
                    <span className="mb-[1px] w-[9px] h-[9px] rounded-full bg-[#FFD400] text-[6px] font-bold flex items-center justify-center">%</span>
                </div>
                <span className="mt-[2px] text-[5px] text-white/70">*T&amp;C apply</span>
            </div>
            {/* the rest of the set: section banners */}
            <div className="flex flex-col gap-[6px]">
                <div className="w-[90px] h-[38px] rounded-[6px] bg-gradient-to-r from-[#2e2a5a] to-[#8b5fa8]" />
                <div className="w-[90px] h-[38px] rounded-[6px] bg-gradient-to-r from-[#8b5fa8] to-[#f0a07a]" />
            </div>
        </div>
    );
}

export function CreateBannerTypeModal({ isOpen, onClose, onSelectType, examples }: CreateBannerTypeModalProps) {
    const { isVisible } = useMenuVisibility();
    const { isAdmin } = useAccess();

    const types: { id: CreateType; menu: string; title: string; description: string; preview: React.ReactNode }[] = [
        {
            id: 'promo', menu: 'Promo Banner', title: 'Promo Banner',
            description: 'Standard promotional banners with vertical themes.',
            preview: <BannerTypeCarousel type="promo" examples={examples?.promo} />,
        },
        {
            id: 'entry-point', menu: 'Product Entry Point', title: 'Product Entry Point',
            description: 'Small banners for app entry points and widgets.',
            preview: <BannerTypeCarousel type="entry_point" examples={examples?.entry} />,
        },
        {
            id: 'dlp', menu: 'DLP Assets', title: 'DLP Assets',
            description: 'A project: the set of assets for a dynamic landing page.',
            preview: examples?.dlp.length ? <ImageRotator images={examples.dlp} alt="DLP Assets" /> : <DlpDummy />,
        },
        {
            id: 'ttd', menu: 'TTD Promo Asset', title: 'TTD Promo Asset',
            description: 'A project: To Do promo banners (2:1, 3:1, 5:1) and brand icon.',
            preview: examples?.ttd.length ? <ImageRotator images={examples.ttd} alt="TTD Promo Asset" /> : <TtdDummy />,
        },
    ];
    // Same visibility as the sidebar (Settings > Menu Management)
    const visible = types.filter((t) => isVisible(t.menu as any, isAdmin));

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="max-w-[680px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="text-[20px] font-bold text-[#303135]">
                        What do you want to create?
                    </DialogTitle>
                    <DialogDescription className="text-[14px] text-[#71747d]">
                        A single banner, or a project with a set of assets.
                    </DialogDescription>
                </DialogHeader>

                <div className="grid grid-cols-2 gap-4 mt-4">
                    {visible.map((type) => (
                        <button
                            key={type.id}
                            onClick={() => onSelectType(type.id)}
                            className="group relative flex flex-col overflow-hidden bg-white rounded-[12px] border-2 border-[#d8dce8] hover:border-[#007BFF] transition-all duration-300 hover:shadow-lg hover:-translate-y-1 text-left"
                        >
                            <div className="w-full">{type.preview}</div>
                            <div className="p-6 pt-4">
                                <h3 className="text-[16px] font-bold text-[#303135] mb-2">{type.title}</h3>
                                <p className="text-[14px] text-[#71747d] leading-relaxed">{type.description}</p>
                            </div>
                        </button>
                    ))}
                </div>
            </DialogContent>
        </Dialog>
    );
}
