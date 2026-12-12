import React from 'react';
import { Swords, ScrollText, Zap, Sparkles, Check } from 'lucide-react';
import { ExpeditionAct, RelicId, SynergyId } from '../game/types';
import { SYNERGY_SPECS } from '../game/ritual';
import { TAVERN_RELIC_REGISTRY } from '../game/catalysts';

interface RunProgressBarProps {
  expeditionAct: ExpeditionAct;
  synergyId: SynergyId;
  relics: RelicId[];
}

const EXPEDITION_NODES: { act: ExpeditionAct; shortLabel: string; kind: 'battle' | 'event' | 'boss' }[] = [
  { act: 1, shortLabel: '波次1', kind: 'battle' },
  { act: 2, shortLabel: '事件1', kind: 'event' },
  { act: 3, shortLabel: '波次2', kind: 'battle' },
  { act: 4, shortLabel: '事件2', kind: 'event' },
  { act: 5, shortLabel: '波次3', kind: 'battle' },
  { act: 6, shortLabel: '事件3', kind: 'event' },
  { act: 7, shortLabel: '终局·索尔', kind: 'boss' },
];

export const RunProgressBar: React.FC<RunProgressBarProps> = ({
  expeditionAct,
  synergyId,
  relics,
}) => {
  const synergy = SYNERGY_SPECS[synergyId];

  return (
    <div className="fixed top-2.5 left-3 z-30 flex flex-wrap items-center gap-1.5 pointer-events-auto max-w-[68vw]">
      {/* 7-Node Parchment Long Night Expedition Ruler */}
      <div className="ink-panel px-2 py-1 flex items-center gap-0.5 text-[10px] font-black">
        {EXPEDITION_NODES.map((n, idx) => {
          const isCurrent = expeditionAct === n.act;
          const isDone = expeditionAct > n.act;
          return (
            <React.Fragment key={n.act}>
              <div
                className={`flex items-center gap-1 px-1.5 py-0.5 border-[1.5px] border-[#09090b] transition-all ${
                  isCurrent
                    ? n.kind === 'boss'
                      ? 'bg-[#7c3aed] text-white shadow-[1px_1px_0px_#09090b]'
                      : n.kind === 'event'
                      ? 'bg-[#b45309] text-[#fef3c7] shadow-[1px_1px_0px_#09090b]'
                      : 'bg-[#d6cbb5] text-[#09090b] shadow-[1px_1px_0px_#09090b]'
                    : isDone
                    ? 'bg-[#14532d]/85 text-[#86efac]'
                    : 'bg-[#14110f] text-[#78716c]'
                }`}
              >
                {isDone ? (
                  <Check className="w-2.5 h-2.5 shrink-0" />
                ) : n.kind === 'boss' ? (
                  <Zap className="w-2.5 h-2.5 shrink-0" />
                ) : n.kind === 'event' ? (
                  <ScrollText className="w-2.5 h-2.5 shrink-0" />
                ) : (
                  <Swords className="w-2.5 h-2.5 shrink-0" />
                )}
                <span className="hidden xl:inline">{n.shortLabel}</span>
                <span className="xl:hidden">{n.act === 7 ? '索尔' : n.act}</span>
              </div>
              {idx < EXPEDITION_NODES.length - 1 && (
                <span className="text-[#57534e] text-[9px]">→</span>
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* Active Synergy Emblem */}
      <div
        title={`${synergy.name}：${synergy.description}`}
        style={{ borderColor: synergy.accentColor }}
        className="ink-panel px-2 py-1 flex items-center gap-1 text-[10px] font-black cursor-help"
      >
        <Sparkles className="w-3 h-3" style={{ color: synergy.accentColor }} />
        <span style={{ color: synergy.accentColor }}>{synergy.name}</span>
      </div>

      {/* Owned Universal Tavern Relics (from Unified 12-Relic Catalyst Registry) */}
      {relics.map((relicId) => {
        const relic = TAVERN_RELIC_REGISTRY[relicId];
        if (!relic) return null;
        return (
          <div
            key={relicId}
            title={`${relic.name}：${relic.description}`}
            className="parchment-tag px-2 py-0.5 flex items-center gap-1 text-[10px] font-black cursor-help"
          >
            <span
              className="w-2 h-2 rounded-full border border-[#09090b]"
              style={{ backgroundColor: relic.accentColor }}
            />
            <span>{relic.name}</span>
          </div>
        );
      })}
    </div>
  );
};
