import React, { useEffect } from 'react';
import { ChevronLeft, ChevronRight, Compass, Play, X } from 'lucide-react';
import type { CameraPreset } from '../scene3d/LiveOffice3D';

export interface TourStep {
  id: string;
  preset: CameraPreset;
  badge: string;
  title: string;
  description: string;
  tip: string;
}

export const TOUR_STEPS: TourStep[] = [
  {
    id: 'welcome',
    preset: 'overview',
    badge: '1 / 6 · PENGENALAN',
    title: 'Selamat Datang di Ruang AI 3D!',
    description:
      'Ini adalah kantor virtual 3D tempat tim AI bekerja secara transparan. Anda bisa memutar ruangan bebas 360° (drag mouse), zoom dengan scroll, atau memilih preset sudut kamera di bar kiri atas.',
    tip: 'Setiap perubahan file di proyek Anda atau uji coba live langsung muncul di ruangan ini secara real-time.',
  },
  {
    id: 'agents',
    preset: 'desks',
    badge: '2 / 6 · TIM AGEN AI',
    title: 'Kenali 4 Agen yang Saling Bekerja Sama',
    description:
      'Agen A (Mandor) menyusun tugas, Agen B (Developer) menulis kode, Agen C (Gemini Auditor) memeriksa celah keamanan & bug, lalu Agen D (Playwright QA) menguji browser. Klik karakter mana saja untuk melihat riwayat pesannya!',
    tip: 'Lencana status di atas kepala agen otomatis menjaga jarak agar tidak pernah saling menimpa.',
  },
  {
    id: 'feedback',
    preset: 'meeting',
    badge: '3 / 6 · FEEDBACK & RAPAT',
    title: 'Busur Feedback 3D, Paket Terbang & Papan Tulis',
    description:
      'Saat agen mengirim tugas atau kritik revisi, muncul busur cahaya melengkung, paket amplop 3D terbang, notifikasi toast di kanan atas, dan kartu "BARU" di panel kanan. Klik Papan Tulis atau Meja Rapat untuk melihat progres tugas & feedback terakhir.',
    tip: 'Perhatikan animasi demo paket feedback yang barusan melintas menuju penerima!',
  },
  {
    id: 'bookshelf',
    preset: 'bookshelf',
    badge: '4 / 6 · AUDIT TRANSPARAN',
    title: 'Rak Piala & Catatan Audit Gemini Asli',
    description:
      'Klik Rak Buku & Piala Emas di sudut ruangan untuk langsung membuka tab Audit Log. Di sana tersimpan kritik mentah asli dari Gemini Auditor beserta status perbaikan Putaran 1 hingga Putaran 2.',
    tip: 'Poster dinding, jam analog real-time, dan tanaman hias hadir sebagai pajangan estetika agar suasana kerja terasa hidup.',
  },
  {
    id: 'cat-pantry',
    preset: 'cat',
    badge: '5 / 6 · DETAIL INTERAKTIF',
    title: 'Kucing Kantor, Pantry Kopi & Lampu Taman',
    description:
      'Banyak detail 3D yang benar-benar berfungsi: klik Kucing Kantor agar ia melompat ceria, klik Pantry/Espresso untuk menyegarkan uap kopi hangat, dan klik Lampu Taman di luar untuk mengganti suasana Siang ↔ Malam!',
    tip: 'Di halaman luar, bendera Merah Putih berkibar lembut dan partikel cahaya melayang ringan di ruangan.',
  },
  {
    id: 'ready',
    preset: 'overview',
    badge: '6 / 6 · SIAP DICOBA',
    title: 'Coba "Uji Live AI-to-AI" atau "Replay Audit"',
    description:
      'Gunakan "Replay Audit" untuk memutar ulang proses saling kirim feedback langkah demi langkah tanpa kuota API, atau klik "Uji Live AI-to-AI" untuk menyuruh Gemini asli mengaudit dan memperbaiki kode secara langsung!',
    tip: 'Anda dapat memutar ulang panduan ini kapan saja lewat tombol "Room Tour" di bar atas.',
  },
];

interface RoomTourOverlayProps {
  open: boolean;
  stepIndex: number;
  onPrev: () => void;
  onNext: () => void;
  onSkip: () => void;
  onFinishAndReplay: () => void;
}

export const RoomTourOverlay: React.FC<RoomTourOverlayProps> = ({
  open,
  stepIndex,
  onPrev,
  onNext,
  onSkip,
  onFinishAndReplay,
}) => {
  const step = TOUR_STEPS[stepIndex] || TOUR_STEPS[0];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === TOUR_STEPS.length - 1;

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onSkip();
      else if (e.key === 'ArrowRight' && !isLast) onNext();
      else if (e.key === 'ArrowLeft' && !isFirst) onPrev();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, isFirst, isLast, onSkip, onNext, onPrev]);

  if (!open) return null;

  return (
    <div className="tour-overlay-card" role="dialog" aria-label="Panduan Room Tour 3D" data-testid="room-tour-card">
      <div className="tour-top">
        <span className="tour-badge">
          <Compass size={12} />
          {step.badge}
        </span>
        <div className="tour-dots" aria-hidden="true">
          {TOUR_STEPS.map((s, idx) => (
            <span
              key={s.id}
              className={`tour-dot ${idx === stepIndex ? 'active' : idx < stepIndex ? 'done' : ''}`}
            />
          ))}
        </div>
        <button
          type="button"
          className="toast-close"
          onClick={onSkip}
          aria-label="Lewati Room Tour"
          title="Lewati Room Tour"
        >
          <X size={14} />
        </button>
      </div>

      <h3 className="tour-title">{step.title}</h3>
      <p className="tour-desc">{step.description}</p>
      <div className="tour-tip">{step.tip}</div>

      <div className="tour-footer">
        <button type="button" className="btn btn-ghost" onClick={onSkip}>
          Lewati
        </button>
        <div className="tour-nav-group">
          {!isFirst && (
            <button type="button" className="btn btn-secondary" onClick={onPrev}>
              <ChevronLeft size={14} />
              <span>Kembali</span>
            </button>
          )}
          {isLast ? (
            <>
              <button type="button" className="btn btn-secondary" onClick={onFinishAndReplay}>
                <Play size={14} />
                <span>Putar Replay</span>
              </button>
              <button type="button" className="btn btn-primary" onClick={onSkip}>
                <span>Mulai Eksplorasi</span>
              </button>
            </>
          ) : (
            <button type="button" className="btn btn-primary" onClick={onNext}>
              <span>Lanjut</span>
              <ChevronRight size={14} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
