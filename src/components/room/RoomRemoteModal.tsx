import { useEffect } from 'react';
import { ChevronsDown, ChevronsUp, LampCeiling, LampFloor, X } from 'lucide-react';
import type { Locale } from '../../i18n/config';
import { t } from '../../i18n/utils';

interface RoomRemoteModalProps {
  open: boolean;
  locale: Locale;
  ceilingLightOn: boolean;
  floorLampOn: boolean;
  curtainRolled: boolean;
  onToggleCeilingLight: () => void;
  onToggleFloorLamp: () => void;
  onToggleCurtain: () => void;
  onClose: () => void;
}

/**
 * Slim handheld physical IR remote popup opened by clicking the 3D remote on the bed.
 */
export default function RoomRemoteModal({
  open,
  locale,
  ceilingLightOn,
  floorLampOn,
  curtainRolled,
  onToggleCeilingLight,
  onToggleFloorLamp,
  onToggleCurtain,
  onClose,
}: RoomRemoteModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const anyActive = ceilingLightOn || floorLampOn;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t(locale, 'pc_world.story.remote_label')}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* Ergonomic Slim Physical Remote Body */}
      <div className="relative flex w-[188px] flex-col items-center rounded-[42px] border border-[#3f3a36] bg-gradient-to-b from-[#2b2724] via-[#1f1c19] to-[#151311] px-4 pb-6 pt-3 text-[#fafaf9] shadow-[0_32px_70px_rgba(0,0,0,0.75),inset_0_2px_2px_rgba(255,255,255,0.14),inset_0_-6px_12px_rgba(0,0,0,0.65)]">
        {/* Top IR Blaster Window Cap */}
        <div className="h-2.5 w-14 rounded-full border border-[#0c0a09] bg-gradient-to-b from-[#09090b] to-[#27201e] shadow-[inset_0_1px_3px_rgba(255,255,255,0.12)]" />

        {/* Tiny IR Activity LED + Close */}
        <div className="mt-2.5 flex w-full items-center justify-between px-1">
          <span
            className={`h-2 w-2 rounded-full transition-colors ${
              anyActive
                ? 'bg-[#fb923c] shadow-[0_0_8px_#fb923c]'
                : 'bg-[#44403c]'
            }`}
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#292524] text-[#a8a29e] shadow-[inset_0_1px_1px_rgba(255,255,255,0.1)] transition-colors hover:text-white"
          >
            <X size={12} />
          </button>
        </div>

        {/* Recessed Rubberized Keypad: Ceiling Lamp + Bedside Lamp */}
        <div className="mt-4 grid w-full grid-cols-2 gap-2.5 rounded-2xl border border-[#12100e] bg-[#141210] p-2.5 shadow-[inset_0_3px_8px_rgba(0,0,0,0.8)]">
          <button
            type="button"
            onClick={onToggleCeilingLight}
            className={`flex flex-col items-center justify-center gap-1 rounded-xl border py-3 transition-all active:translate-y-0.5 ${
              ceilingLightOn
                ? 'border-[#f59e0b]/80 bg-gradient-to-b from-[#3a3126] to-[#29221a] text-[#fde68a] shadow-[0_2px_8px_rgba(245,158,11,0.25),inset_0_1px_1px_rgba(255,255,255,0.18)]'
                : 'border-[#2e2925] bg-gradient-to-b from-[#26221f] to-[#1c1917] text-[#a8a29e] shadow-[0_2px_4px_rgba(0,0,0,0.5)]'
            }`}
          >
            <LampCeiling size={18} />
            <span className="font-[var(--font-heading)] text-[10px] font-bold tracking-wide">
              {t(locale, 'pc_world.story.ceiling_label')}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleFloorLamp}
            className={`flex flex-col items-center justify-center gap-1 rounded-xl border py-3 transition-all active:translate-y-0.5 ${
              floorLampOn
                ? 'border-[#f59e0b]/80 bg-gradient-to-b from-[#3a3126] to-[#29221a] text-[#fde68a] shadow-[0_2px_8px_rgba(245,158,11,0.25),inset_0_1px_1px_rgba(255,255,255,0.18)]'
                : 'border-[#2e2925] bg-gradient-to-b from-[#26221f] to-[#1c1917] text-[#a8a29e] shadow-[0_2px_4px_rgba(0,0,0,0.5)]'
            }`}
          >
            <LampFloor size={18} />
            <span className="font-[var(--font-heading)] text-[10px] font-bold tracking-wide">
              {t(locale, 'pc_world.story.floor_lamp_label')}
            </span>
          </button>
        </div>

        {/* Lower Tactile Rocker: Motorized Curtain Roll */}
        <div className="mt-3 w-full rounded-2xl border border-[#12100e] bg-[#141210] p-2.5 shadow-[inset_0_3px_8px_rgba(0,0,0,0.8)]">
          <button
            type="button"
            onClick={onToggleCurtain}
            className={`flex w-full items-center justify-center gap-2 rounded-xl border py-2.5 transition-all active:translate-y-0.5 ${
              curtainRolled
                ? 'border-[#fbbf24]/80 bg-gradient-to-b from-[#b45309] to-[#78350f] text-[#fef3c7] shadow-[0_2px_8px_rgba(217,119,6,0.3),inset_0_1px_1px_rgba(255,255,255,0.2)]'
                : 'border-[#2e2925] bg-gradient-to-b from-[#26221f] to-[#1c1917] text-[#d6d3d1] shadow-[0_2px_4px_rgba(0,0,0,0.5)]'
            }`}
          >
            {curtainRolled ? <ChevronsDown size={16} /> : <ChevronsUp size={16} />}
            <span className="font-[var(--font-heading)] text-[10px] font-bold tracking-wide">
              {t(locale, curtainRolled ? 'pc_world.story.curtain_up' : 'pc_world.story.curtain_down')}
            </span>
          </button>
        </div>

        {/* Molded Brand Engraving */}
        <span className="mt-5 font-[var(--font-mono)] text-[9px] font-bold tracking-[0.28em] text-[#57534e]">
          BCT0902
        </span>
      </div>
    </div>
  );
}
