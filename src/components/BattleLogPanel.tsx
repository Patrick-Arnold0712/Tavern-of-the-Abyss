import React, { useEffect, useRef, useState } from 'react';
import { ScrollText, ChevronDown, ChevronUp } from 'lucide-react';

export interface BattleLogEntry {
  id: string;
  turn: number;
  actor: 'player' | 'enemy' | 'system';
  text: string;
}

interface BattleLogPanelProps {
  entries: BattleLogEntry[];
  currentTurn: number;
}

export const BattleLogPanel: React.FC<BattleLogPanelProps> = ({
  entries,
  currentTurn,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!collapsed && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [entries.length, collapsed]);

  return (
    <div className="fixed top-12 left-3 z-30 w-[250px] md:w-[305px] pointer-events-auto">
      <div className="ink-panel overflow-hidden">
        {/* Header Bar */}
        <button
          type="button"
          onClick={() => setCollapsed((p) => !p)}
          className="w-full flex items-center justify-between px-2.5 py-1.5 bg-[#1c1613] hover:bg-[#29201b] border-b-2 border-[#09090b] cursor-pointer text-left"
        >
          <div className="flex items-center gap-1.5">
            <ScrollText className="w-3.5 h-3.5 text-[#ffb703]" />
            <span className="font-calligraphy font-black text-xs text-[#fde68a] tracking-wider">
              战况纪要
            </span>
            <span className="px-1.5 py-0.2 bg-[#09090b] text-[#d6cbb5] text-[10px] font-black">
              第 {currentTurn} 回合
            </span>
          </div>
          {collapsed ? (
            <ChevronDown className="w-3.5 h-3.5 text-[#d6cbb5]" />
          ) : (
            <ChevronUp className="w-3.5 h-3.5 text-[#d6cbb5]" />
          )}
        </button>

        {/* Scrollable Action Feed */}
        {!collapsed && (
          <div
            ref={scrollRef}
            className="max-h-[148px] overflow-y-auto px-2.5 py-2 space-y-1.5 bg-[#120e0c]/95 text-[11px] leading-snug"
          >
            {entries.length === 0 ? (
              <div className="text-[#78716c] italic">等待本回合行动……</div>
            ) : (
              entries.map((entry) => {
                const badgeClass =
                  entry.actor === 'enemy'
                    ? 'bg-[#7f1d1d] text-[#fecaca]'
                    : entry.actor === 'system'
                    ? 'bg-[#0c4a6e] text-[#bae6fd]'
                    : 'bg-[#78350f] text-[#fde68a]';
                const actorLabel =
                  entry.actor === 'enemy'
                    ? '敌方'
                    : entry.actor === 'system'
                    ? '场况'
                    : '你';

                return (
                  <div
                    key={entry.id}
                    className="flex items-start gap-1.5 border-b border-[#292524]/80 pb-1 last:border-b-0 last:pb-0"
                  >
                    <span className="shrink-0 text-[9px] font-black text-[#a8a29e] mt-0.5">
                      R{entry.turn}
                    </span>
                    <span
                      className={`shrink-0 px-1 py-0.2 border border-[#09090b] text-[9px] font-black ${badgeClass}`}
                    >
                      {actorLabel}
                    </span>
                    <span className="text-[#e7dfd1] break-words">{entry.text}</span>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
};
