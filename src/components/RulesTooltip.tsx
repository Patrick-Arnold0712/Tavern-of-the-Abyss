import React, { useEffect, useState } from 'react';
import { HelpCircle, Volume2, VolumeX, FastForward, Disc3, Lock, RefreshCw } from 'lucide-react';
import { BGM_META, BgmScene, soundEngine } from '../audio/soundEngine';

interface RulesTooltipProps {
  speed: 1 | 2;
  onToggleSpeed: () => void;
  muted: boolean;
  onToggleMute: () => void;
}

const BGM_ORDER: BgmScene[] = ['tavern', 'battle', 'rift'];

export const RulesTooltip: React.FC<RulesTooltipProps> = ({
  speed,
  onToggleSpeed,
  muted,
  onToggleMute,
}) => {
  const [open, setOpen] = useState(false);
  const [gramophoneOpen, setGramophoneOpen] = useState(false);
  const [activeBgm, setActiveBgm] = useState<BgmScene>(() => soundEngine.getActiveBgm());
  const [lockedBgm, setLockedBgm] = useState<BgmScene | null>(() => soundEngine.getLockedBgm());

  useEffect(() => {
    return soundEngine.subscribeBgm(() => {
      setActiveBgm(soundEngine.getActiveBgm());
      setLockedBgm(soundEngine.getLockedBgm());
    });
  }, []);

  return (
    <div className="fixed top-3 right-3 z-40 flex items-center gap-2">
      {/* 1x / 2x Speed Toggle */}
      <button
        type="button"
        onClick={() => {
          soundEngine.playButtonClick();
          onToggleSpeed();
        }}
        className={`flex items-center gap-1.5 px-2.5 py-1.5 border-[3px] border-[#09090b] font-black text-xs shadow-[3px_4px_0px_#09090b] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all cursor-pointer ${
          speed === 2
            ? 'parchment-tag'
            : 'bg-[#292524] text-[#e7dfd1] hover:bg-[#44403c]'
        }`}
        title="切换递酒结算与 Boss 动画速度"
      >
        <FastForward className="w-3.5 h-3.5 stroke-[2.8]" />
        <span>{speed}x 速度</span>
      </button>

      {/* Vintage Gramophone BGM Switcher */}
      <div className="relative">
        <button
          type="button"
          onClick={() => {
            soundEngine.playButtonClick();
            setOpen(false);
            setGramophoneOpen((p) => !p);
          }}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 border-[3px] border-[#09090b] font-black text-xs shadow-[3px_4px_0px_#09090b] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all cursor-pointer ${
            gramophoneOpen
              ? 'parchment-tag'
              : 'bg-[#292524] text-[#e7dfd1] hover:bg-[#44403c]'
          }`}
          title="留声机切歌器（400ms 平滑淡入淡出）"
        >
          <Disc3
            className={`w-3.5 h-3.5 text-[#ffb703] ${!muted ? 'animate-spin' : ''}`}
            style={{ animationDuration: '5s' }}
          />
          <span className="hidden sm:inline">{BGM_META[activeBgm].label}</span>
          {lockedBgm && <Lock className="w-3 h-3 text-[#f97316]" />}
        </button>

        {gramophoneOpen && (
          <div className="absolute right-0 top-full mt-2.5 w-64 z-50">
            <div className="h-3 w-[104%] -ml-[2%] bg-gradient-to-b from-[#4a2b18] to-[#1a0e08] border-[3px] border-[#09090b] shadow-[3px_3px_0px_#09090b]" />
            <div className="ink-panel comic-halftone p-3 text-xs text-[#e7dfd1] border-y-0 space-y-2">
              <div className="flex items-center justify-between border-b-2 border-[#57534e] pb-1.5">
                <span className="font-calligraphy font-black text-[#ffb703] text-sm tracking-wider">
                  归墟留声机 · 唱片机
                </span>
                <button
                  type="button"
                  onClick={() => setGramophoneOpen(false)}
                  className="font-black text-[#dc2626] hover:scale-110 cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-1.5">
                {BGM_ORDER.map((scene) => {
                  const meta = BGM_META[scene];
                  const isPlaying = activeBgm === scene;
                  const isLocked = lockedBgm === scene;
                  return (
                    <button
                      key={scene}
                      type="button"
                      onClick={() => {
                        soundEngine.playButtonClick();
                        soundEngine.setManualBgm(scene);
                      }}
                      className={`w-full flex items-center justify-between px-2.5 py-2 border-[2px] border-[#09090b] text-left cursor-pointer transition-all ${
                        isPlaying
                          ? 'bg-[#d6cbb5] text-[#09090b] shadow-[2px_2px_0px_#09090b]'
                          : 'bg-[#171311] text-[#d6cbb5] hover:bg-[#292524]'
                      }`}
                    >
                      <div>
                        <div className="font-black text-xs flex items-center gap-1.5">
                          <span>{meta.label}</span>
                          {isLocked && <Lock className="w-3 h-3 text-[#b45309]" />}
                        </div>
                        <div
                          className={`text-[10px] ${
                            isPlaying ? 'text-[#57534e]' : 'text-[#a8a29e]'
                          }`}
                        >
                          {meta.subtitle}
                        </div>
                      </div>
                      {isPlaying && (
                        <span className="text-[10px] font-black px-1.5 py-0.5 bg-[#09090b] text-[#ffb703]">
                          PLAY
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playButtonClick();
                  soundEngine.setManualBgm(null);
                }}
                className={`w-full flex items-center justify-center gap-1.5 py-1.5 border-[2px] border-[#09090b] font-black text-[11px] cursor-pointer ${
                  lockedBgm === null
                    ? 'bg-[#1e3a8a] text-[#e0f2fe]'
                    : 'bg-[#292524] text-[#d6cbb5] hover:bg-[#44403c]'
                }`}
              >
                <RefreshCw className="w-3 h-3" />
                <span>{lockedBgm === null ? '已开启 · 场景自动切歌' : '恢复场景自动切歌'}</span>
              </button>
            </div>
            <div className="h-3 w-[104%] -ml-[2%] bg-gradient-to-b from-[#4a2b18] to-[#1a0e08] border-[3px] border-[#09090b] shadow-[4px_5px_0px_#09090b]" />
          </div>
        )}
      </div>

      {/* Audio Mute Toggle */}
      <button
        type="button"
        onClick={onToggleMute}
        className="p-1.5 bg-[#292524] hover:bg-[#44403c] text-[#e7dfd1] border-[3px] border-[#09090b] shadow-[3px_4px_0px_#09090b] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all cursor-pointer"
        title={muted ? '开启音乐与音效' : '静音（音乐与音效）'}
      >
        {muted ? (
          <VolumeX className="w-4 h-4 text-[#dc2626]" />
        ) : (
          <Volume2 className="w-4 h-4 text-[#38bdf8]" />
        )}
      </button>

      {/* Unfurled Dark-Parchment Scroll Rules Panel */}
      <div className="relative">
        <button
          type="button"
          onClick={() => {
            soundEngine.playButtonClick();
            setGramophoneOpen(false);
            setOpen((prev) => !prev);
          }}
          className="flex items-center gap-1.5 px-2.5 py-1.5 parchment-tag font-black text-xs active:translate-x-[2px] active:translate-y-[2px] transition-all cursor-pointer"
        >
          <HelpCircle className="w-3.5 h-3.5 stroke-[2.8]" />
          <span>酒馆规矩</span>
        </button>

        {open && (
          <div className="absolute right-0 top-full mt-2.5 w-80 md:w-96 z-50">
            <div className="h-3.5 w-[104%] -ml-[2%] bg-gradient-to-b from-[#4a2b18] to-[#1a0e08] border-[3px] border-[#09090b] shadow-[3px_3px_0px_#09090b]" />

            <div className="ink-panel comic-halftone p-4 text-xs md:text-sm text-[#e7dfd1] border-y-0">
              <div className="flex items-center justify-between border-b-2 border-[#57534e] pb-2 mb-2.5">
                <span className="font-calligraphy font-black text-[#ffb703] text-base tracking-wider">
                  归墟酒馆 · 营业规矩
                </span>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="w-6 h-6 flex items-center justify-center font-black text-base text-[#dc2626] hover:scale-110 transition-transform cursor-pointer"
                  title="关闭"
                >
                  ✕
                </button>
              </div>

              <ul className="space-y-2 leading-relaxed text-[#d6cbb5]">
                <li>
                  <span className="font-black text-[#ffb703]">1. 七幕长夜肉鸽远征：</span>
                  先在吧台亲手完成 <span className="font-black text-white">投料 → 施法 → 选杯 → 火种附魔</span>，随后历经「3 波随机对战（含双怪同屏，点击立绘可切换红准星目标）× 3 波不重复酒馆奇遇」，最终迎战第 7 幕【雷神索尔的心魔】！
                </li>
                <li>
                  <span className="font-black text-[#38bdf8]">2. 资源与酒精度过载：</span>
                  每回合基础精力 <span className="font-black text-white">3</span> 枚符文筹码。第 3 张 0 费牌起触发<span className="text-[#ef4444] font-black">【酒精度过载】</span>临时变为 1 费（冥河彼岸花蜜可豁免首次）。
                </li>
                <li>
                  <span className="font-black text-[#fb923c]">3. 废液桶、魂火与霜陨反震：</span>
                  废液桶每回合第 1 次免费滤牌，第 2 次 -3 HP；【魂火】上限 3 层；【霜陨余烬】留盾 30%（冰川搅和 40%），反震 50%→75%（同回合多段每次 -15%，最低 15%，对雷盾 130% 破盾）。
                </li>
                <li>
                  <span className="font-black text-[#c084fc]">4. 终局雷神心魔循环：</span>
                  首回合 5×3（彼岸花蜜降至 4×3）+ 浊酒残渣 → 循环：6×3 连砸 → 16 重锤 → 蓄力 +15 雷盾。半血 (≤140) 狂暴全伤 +25% 且每回合 +10 盾并额外洗入诅咒！
                </li>
              </ul>
            </div>

            <div className="h-3.5 w-[104%] -ml-[2%] bg-gradient-to-b from-[#4a2b18] to-[#1a0e08] border-[3px] border-[#09090b] shadow-[4px_5px_0px_#09090b]" />
          </div>
        )}
      </div>
    </div>
  );
};
