/**
 * Standardized Hot-Pluggable Asset Manifest for 《归墟酒馆：Tavern of the Abyss》
 *
 * Automatically probes `.png`, `.jpg`, `.gif`, and `.mp4` candidates under `public/assets/`.
 * Drop matching files into `public/assets/{bg,characters,props,videos}/` and refresh!
 */

export interface AssetSpec {
  id: string;
  path: string;
  altPaths?: readonly string[];
  label: string;
  dimensions: string;
  kind: 'image' | 'video';
  blendMode?: 'normal' | 'screen' | 'multiply';
}

export const ASSETS_MANIFEST = {
  bg: {
    startCover: {
      id: 'start_cover',
      path: './assets/bg/start_cover.jpg',
      altPaths: ['./assets/bg/start_cover.png', './assets/bg/tavern_bg.jpg'],
      label: '归墟酒馆主视觉封面',
      dimensions: '1920×1080 (16:9)',
      kind: 'image',
      blendMode: 'normal',
    },
    tavernBg: {
      id: 'tavern_bg',
      path: './assets/bg/tavern_bg.jpg',
      altPaths: ['./assets/bg/tavern_bg.png'],
      label: '归墟酒馆内景',
      dimensions: '1920×1080 (16:9)',
      kind: 'image',
      blendMode: 'normal',
    },
    barCounter: {
      id: 'bar_counter',
      path: './assets/bg/bar_counter.jpg',
      altPaths: ['./assets/bg/bar_counter.png'],
      label: '第一人称木质吧台桌面',
      dimensions: '1920×410 (底部38%)',
      kind: 'image',
      blendMode: 'normal',
    },
  },
  enemies: {
    enemy_act1_berserker: {
      id: 'enemy_act1_berserker',
      path: './assets/enemies/enemy_act1_berserker.jpg',
      altPaths: ['./assets/enemies/enemy_act1_berserker.png', './assets/characters/berserker_ghost.jpg'],
      label: '阿斯加德狂战士残魂',
      dimensions: '1024×768',
      kind: 'image',
    },
    enemy_act1_ferryman: {
      id: 'enemy_act1_ferryman',
      path: './assets/enemies/enemy_act1_ferryman.jpg',
      altPaths: ['./assets/enemies/enemy_act1_ferryman.png'],
      label: '冥河摆渡残躯',
      dimensions: '1024×576',
      kind: 'image',
    },
    enemy_act1_dwarf: {
      id: 'enemy_act1_dwarf',
      path: './assets/enemies/enemy_act1_dwarf.jpg',
      altPaths: ['./assets/enemies/enemy_act1_dwarf.png'],
      label: '锈甲矮人酒鬼',
      dimensions: '1024×576',
      kind: 'image',
    },
    enemy_act1_hound: {
      id: 'enemy_act1_hound',
      path: './assets/enemies/enemy_act1_hound.jpg',
      altPaths: ['./assets/enemies/enemy_act1_hound.png'],
      label: '寒霜猎犬狼灵',
      dimensions: '1024×576',
      kind: 'image',
    },
    enemy_act2_valkyrie: {
      id: 'enemy_act2_valkyrie',
      path: './assets/enemies/enemy_act2_valkyrie.jpg',
      altPaths: ['./assets/enemies/enemy_act2_valkyrie.png'],
      label: '堕落瓦尔基里残翼',
      dimensions: '1024×576',
      kind: 'image',
    },
    enemy_act2_wyrm_cultist: {
      id: 'enemy_act2_wyrm_cultist',
      path: './assets/enemies/enemy_act2_wyrm_cultist.jpg',
      altPaths: ['./assets/enemies/enemy_act2_wyrm_cultist.png'],
      label: '深渊雷蜥祭司',
      dimensions: '1024×576',
      kind: 'image',
    },
    enemy_act2_stitcher: {
      id: 'enemy_act2_stitcher',
      path: './assets/enemies/enemy_act2_stitcher.jpg',
      altPaths: ['./assets/enemies/enemy_act2_stitcher.png'],
      label: '赫尔海姆缝尸匠',
      dimensions: '1024×576',
      kind: 'image',
    },
    enemy_act2_ashkin: {
      id: 'enemy_act2_ashkin',
      path: './assets/enemies/enemy_act2_ashkin.jpg',
      altPaths: ['./assets/enemies/enemy_act2_ashkin.png'],
      label: '灰烬巨人火灵',
      dimensions: '1024×576',
      kind: 'image',
    },
  },
  characters: {
    berserkerGhost: {
      id: 'berserker_ghost',
      path: './assets/characters/berserker_ghost.jpg',
      altPaths: ['./assets/characters/berserker_ghost.png'],
      label: '阿斯加德狂战士残魂',
      dimensions: '1024×576 (第1幕前哨战)',
      kind: 'image',
      blendMode: 'normal',
    },
    thorNormal: {
      id: 'thor_normal',
      path: './assets/characters/thor_normal.png',
      label: '常态宿醉索尔半身像',
      dimensions: '960×720 (透明PNG/米白底)',
      kind: 'image',
      blendMode: 'normal',
    },
    thorDemon: {
      id: 'thor_demon',
      path: './assets/characters/thor_demon.png',
      label: '雷神心魔实体',
      dimensions: '960×720 (透明PNG/米白底)',
      kind: 'image',
      blendMode: 'normal',
    },
    demonIdleGif: {
      id: 'demon_idle_gif',
      path: './assets/characters/demon_idle.gif',
      label: '心魔浮空待机动画',
      dimensions: 'GIF Loop',
      kind: 'image',
      blendMode: 'screen',
    },
    demonRageGif: {
      id: 'demon_rage_gif',
      path: './assets/characters/demon_rage.gif',
      label: '心魔能量爆发动画',
      dimensions: 'GIF Loop',
      kind: 'image',
      blendMode: 'screen',
    },
    demonHitGif: {
      id: 'demon_hit_gif',
      path: './assets/characters/demon_hit.gif',
      label: '心魔受击冲击动画',
      dimensions: 'GIF',
      kind: 'image',
      blendMode: 'screen',
    },
  },
  props: {
    soulCup: {
      id: 'soul_cup',
      path: './assets/props/soul_cup.png',
      altPaths: ['./assets/props/soul_cup.jpg'],
      label: '灵魂酒杯空杯容器',
      dimensions: '320×400 (黑底screen去背)',
      kind: 'image',
      blendMode: 'screen',
    },
    slopBucket: {
      id: 'slop_bucket',
      path: './assets/props/slop_bucket.png',
      altPaths: ['./assets/props/slop_bucket.jpg'],
      label: '吧台废液桶',
      dimensions: '240×260 (黑底screen去背)',
      kind: 'image',
      blendMode: 'screen',
    },
    baseIce: {
      id: 'base_ice',
      path: './assets/props/base_ice.png',
      altPaths: ['./assets/props/base_ice.jpg'],
      label: '亚斯加德冰酿基酒瓶',
      dimensions: '180×320 (黑底screen去背)',
      kind: 'image',
      blendMode: 'screen',
    },
    baseFire: {
      id: 'base_fire',
      path: './assets/props/base_fire.png',
      altPaths: ['./assets/props/base_fire.jpg'],
      label: '炼丹烧刀子基酒瓶',
      dimensions: '180×320 (黑底screen去背)',
      kind: 'image',
      blendMode: 'screen',
    },
  },
  brewing: {
    mixing_vessel: {
      id: 'mixing_vessel',
      path: './assets/items/mixing_vessel.jpg',
      altPaths: ['./assets/items/mixing_vessel.png', './assets/brewing/mixing_vessel.png'],
      label: '归墟铸铁调酒壶',
      dimensions: '256×280 (纯黑底去背)',
      kind: 'image',
    },
    glass_rocks: {
      id: 'glass_rocks',
      path: './assets/brewing/glass_rocks.jpg',
      altPaths: ['./assets/brewing/glass_rocks.png'],
      label: '刻痕古典杯',
      dimensions: '256×256',
      kind: 'image',
    },
    glass_chalice: {
      id: 'glass_chalice',
      path: './assets/brewing/glass_chalice.jpg',
      altPaths: ['./assets/brewing/glass_chalice.png'],
      label: '霜纹高脚杯',
      dimensions: '256×256',
      kind: 'image',
    },
    glass_horn: {
      id: 'glass_horn',
      path: './assets/brewing/glass_horn.jpg',
      altPaths: ['./assets/brewing/glass_horn.png'],
      label: '符文角杯',
      dimensions: '256×256',
      kind: 'image',
    },
    ing_frost_shard: {
      id: 'ing_frost_shard',
      path: './assets/brewing/ing_frost_shard.jpg',
      altPaths: ['./assets/brewing/ing_frost_shard.png'],
      label: '霜巨人碎冰',
      dimensions: '200×200',
      kind: 'image',
    },
    ing_styx_nectar: {
      id: 'ing_styx_nectar',
      path: './assets/brewing/ing_styx_nectar.jpg',
      altPaths: ['./assets/brewing/ing_styx_nectar.png'],
      label: '冥河彼岸花蜜',
      dimensions: '200×200',
      kind: 'image',
    },
    ing_yggdrasil_char: {
      id: 'ing_yggdrasil_char',
      path: './assets/brewing/ing_yggdrasil_char.jpg',
      altPaths: ['./assets/brewing/ing_yggdrasil_char.png'],
      label: '世界树焦炭木屑',
      dimensions: '200×200',
      kind: 'image',
    },
    ing_wyrm_venom: {
      id: 'ing_wyrm_venom',
      path: './assets/brewing/ing_wyrm_venom.jpg',
      altPaths: ['./assets/brewing/ing_wyrm_venom.png'],
      label: '深渊雷蜥毒腺',
      dimensions: '200×200',
      kind: 'image',
    },
    ing_thor_crystal: {
      id: 'ing_thor_crystal',
      path: './assets/brewing/ing_thor_crystal.png',
      altPaths: ['./assets/brewing/ing_thor_crystal.jpg', './assets/brewing/kindling_thunder.jpg'],
      label: '雷神胡须雷晶',
      dimensions: '200×200',
      kind: 'image',
    },
    tech_hard_shake: {
      id: 'tech_hard_shake',
      path: './assets/brewing/tech_hard_shake.jpg',
      altPaths: ['./assets/brewing/tech_hard_shake.png'],
      label: '暴风波士顿摇和',
      dimensions: '200×200',
      kind: 'image',
    },
    tech_spiral_stir: {
      id: 'tech_spiral_stir',
      path: './assets/brewing/tech_spiral_stir.jpg',
      altPaths: ['./assets/brewing/tech_spiral_stir.png'],
      label: '冰川螺旋搅和',
      dimensions: '200×200',
      kind: 'image',
    },
    tech_torch_sear: {
      id: 'tech_torch_sear',
      path: './assets/brewing/tech_torch_sear.jpg',
      altPaths: ['./assets/brewing/tech_torch_sear.png'],
      label: '喷枪直火炙烤',
      dimensions: '200×200',
      kind: 'image',
    },
    kindling_alchemy: {
      id: 'kindling_alchemy',
      path: './assets/brewing/kindling_alchemy.jpg',
      altPaths: ['./assets/brewing/kindling_alchemy.png'],
      label: '业火残芯',
      dimensions: '200×200',
      kind: 'image',
    },
    kindling_frostfall: {
      id: 'kindling_frostfall',
      path: './assets/brewing/kindling_frostfall.jpg',
      altPaths: ['./assets/brewing/kindling_frostfall.png'],
      label: '霜陨余烬',
      dimensions: '200×200',
      kind: 'image',
    },
    kindling_thunder: {
      id: 'kindling_thunder',
      path: './assets/brewing/kindling_thunder.jpg',
      altPaths: ['./assets/brewing/kindling_thunder.png'],
      label: '劫雷初火',
      dimensions: '200×200',
      kind: 'image',
    },
  },
  vfx: {
    iceShards: {
      id: 'vfx_ice_shards',
      path: './assets/vfx/vfx_ice_shards.jpg',
      altPaths: ['./assets/vfx/vfx_ice_shards.png'],
      label: '锯齿冰晶碎片簇',
      dimensions: '512×512 (纯黑底screen)',
      kind: 'image',
      blendMode: 'screen',
    },
    liquidSplash: {
      id: 'vfx_liquid_splash',
      path: './assets/vfx/vfx_liquid_splash.jpg',
      altPaths: ['./assets/vfx/vfx_liquid_splash.png'],
      label: '美漫飞溅液滴冠',
      dimensions: '512×512 (纯黑底screen)',
      kind: 'image',
      blendMode: 'screen',
    },
    flameBurst: {
      id: 'vfx_flame_burst',
      path: './assets/vfx/vfx_flame_burst.jpg',
      altPaths: ['./assets/vfx/vfx_flame_burst.png'],
      label: '焦橙暗红漫画火舌',
      dimensions: '512×512 (纯黑底screen)',
      kind: 'image',
      blendMode: 'screen',
    },
    frostVortex: {
      id: 'vfx_frost_vortex',
      path: './assets/vfx/vfx_frost_vortex.jpg',
      altPaths: ['./assets/vfx/vfx_frost_vortex.png'],
      label: '冰霜螺旋水涡',
      dimensions: '512×512 (纯黑底screen)',
      kind: 'image',
      blendMode: 'screen',
    },
    lightningArc: {
      id: 'vfx_lightning_arc',
      path: './assets/vfx/vfx_lightning_arc.jpg',
      altPaths: ['./assets/vfx/vfx_lightning_arc.png'],
      label: '锯齿雷电弧束',
      dimensions: '512×512 (纯黑底screen)',
      kind: 'image',
      blendMode: 'screen',
    },
    runeCircle: {
      id: 'vfx_rune_circle',
      path: './assets/vfx/vfx_rune_circle.jpg',
      altPaths: ['./assets/vfx/vfx_rune_circle.png'],
      label: '北欧卢恩附魔法阵',
      dimensions: '512×512 (纯黑底screen)',
      kind: 'image',
      blendMode: 'screen',
    },
    smokeCloud: {
      id: 'vfx_smoke_cloud',
      path: './assets/vfx/vfx_smoke_cloud.jpg',
      altPaths: ['./assets/vfx/vfx_smoke_cloud.png'],
      label: '美漫卷曲暗烟云',
      dimensions: '512×512 (纯黑底screen)',
      kind: 'image',
      blendMode: 'screen',
    },
    speedLines: {
      id: 'vfx_speed_lines',
      path: './assets/vfx/vfx_speed_lines.jpg',
      altPaths: ['./assets/vfx/vfx_speed_lines.png'],
      label: '美漫爆发速度线环',
      dimensions: '512×512 (纯黑底screen)',
      kind: 'image',
      blendMode: 'screen',
    },
    sfxClink: {
      id: 'sfx_clink',
      path: './assets/vfx/sfx_clink.jpg',
      label: 'CLINK 拟声词',
      dimensions: '512×512',
      kind: 'image',
      blendMode: 'screen',
    },
    sfxSplash: {
      id: 'sfx_splash',
      path: './assets/vfx/sfx_splash.jpg',
      label: 'SPLASH 拟声词',
      dimensions: '512×512',
      kind: 'image',
      blendMode: 'screen',
    },
    sfxShake: {
      id: 'sfx_shake',
      path: './assets/vfx/sfx_shake.jpg',
      label: 'SHAKE 拟声词',
      dimensions: '512×512',
      kind: 'image',
      blendMode: 'screen',
    },
    sfxIgnite: {
      id: 'sfx_ignite',
      path: './assets/vfx/sfx_ignite.jpg',
      label: 'IGNITE 拟声词',
      dimensions: '512×512',
      kind: 'image',
      blendMode: 'screen',
    },
    sfxKrakoom: {
      id: 'sfx_krakoom',
      path: './assets/vfx/sfx_krakoom.jpg',
      label: 'KRAKOOM 拟声词',
      dimensions: '512×512',
      kind: 'image',
      blendMode: 'screen',
    },
    sfxShatter: {
      id: 'sfx_shatter',
      path: './assets/vfx/sfx_shatter.jpg',
      label: 'SHATTER 拟声词',
      dimensions: '512×512',
      kind: 'image',
      blendMode: 'screen',
    },
    sfxOverflow: {
      id: 'sfx_overflow',
      path: './assets/vfx/sfx_overflow.jpg',
      label: 'OVERFLOW 拟声词',
      dimensions: '512×512',
      kind: 'image',
      blendMode: 'screen',
    },
    sfxOverload: {
      id: 'sfx_overload',
      path: './assets/vfx/sfx_overload.jpg',
      label: 'OVERLOAD 拟声词',
      dimensions: '512×512',
      kind: 'image',
      blendMode: 'screen',
    },
  },
  cards: {
    card_01: { id: 'card_01', path: './assets/cards/card_01.jpg', altPaths: ['./assets/cards/card_01.png'], label: 'No. 01 霜冻冰摇壶', dimensions: '512×768', kind: 'image' },
    card_02: { id: 'card_02', path: './assets/cards/card_02.jpg', altPaths: ['./assets/cards/card_02.png'], label: 'No. 02 凿冰球凿', dimensions: '512×768', kind: 'image' },
    card_03: { id: 'card_03', path: './assets/cards/card_03.jpg', altPaths: ['./assets/cards/card_03.png'], label: 'No. 03 螺旋吧勺引流', dimensions: '512×768', kind: 'image' },
    card_04: { id: 'card_04', path: './assets/cards/card_04.jpg', altPaths: ['./assets/cards/card_04.png'], label: 'No. 04 忘川冰盐杯口', dimensions: '512×768', kind: 'image' },
    card_05: { id: 'card_05', path: './assets/cards/card_05.jpg', altPaths: ['./assets/cards/card_05.png'], label: 'No. 05 零度干冰倾注', dimensions: '512×768', kind: 'image' },
    card_06: { id: 'card_06', path: './assets/cards/card_06.jpg', altPaths: ['./assets/cards/card_06.png'], label: 'No. 06 炙烤肉桂烟熏', dimensions: '512×768', kind: 'image' },
    card_07: { id: 'card_07', path: './assets/cards/card_07.jpg', altPaths: ['./assets/cards/card_07.png'], label: 'No. 07 烈酒焚纸滤渣', dimensions: '512×768', kind: 'image' },
    card_08: { id: 'card_08', path: './assets/cards/card_08.jpg', altPaths: ['./assets/cards/card_08.png'], label: 'No. 08 过桶陈酿倾倒', dimensions: '512×768', kind: 'image' },
    card_09: { id: 'card_09', path: './assets/cards/card_09.jpg', altPaths: ['./assets/cards/card_09.png'], label: 'No. 09 魔鬼椒苦精滴管', dimensions: '512×768', kind: 'image' },
    card_10: { id: 'card_10', path: './assets/cards/card_10.jpg', altPaths: ['./assets/cards/card_10.png'], label: 'No. 10 喷枪焦糖炙烤', dimensions: '512×768', kind: 'image' },
    card_11: { id: 'card_11', path: './assets/cards/card_11.jpg', altPaths: ['./assets/cards/card_11.png'], label: 'No. 11 燃烧苦艾酒塔', dimensions: '512×768', kind: 'image' },
    card_12: { id: 'card_12', path: './assets/cards/card_12.jpg', altPaths: ['./assets/cards/card_12.png'], label: 'No. 12 彼岸青柠压汁', dimensions: '512×768', kind: 'image' },
    card_14: { id: 'card_14', path: './assets/cards/card_14.jpg', altPaths: ['./assets/cards/card_14.png'], label: 'No. 14 妙尔尼尔残响', dimensions: '512×768', kind: 'image' },
    card_15: { id: 'card_15', path: './assets/cards/card_15.jpg', altPaths: ['./assets/cards/card_15.png'], label: 'No. 15 超载雷浆', dimensions: '512×768', kind: 'image' },
    card_16: { id: 'card_16', path: './assets/cards/card_16.jpg', altPaths: ['./assets/cards/card_16.png'], label: 'No. 16 引雷针冰块', dimensions: '512×768', kind: 'image' },
    card_17: { id: 'card_17', path: './assets/cards/card_17.jpg', altPaths: ['./assets/cards/card_17.png'], label: 'No. 17 黑雷淬火', dimensions: '512×768', kind: 'image' },
    card_18: { id: 'card_18', path: './assets/cards/card_18.jpg', altPaths: ['./assets/cards/card_18.png'], label: 'No. 18 诸神黄昏余震', dimensions: '512×768', kind: 'image' },
    card_19: { id: 'card_19', path: './assets/cards/card_19.jpg', altPaths: ['./assets/cards/card_19.png'], label: 'No. 19 星髓醒神露', dimensions: '512×768', kind: 'image' },
    card_20: { id: 'card_20', path: './assets/cards/card_20.jpg', altPaths: ['./assets/cards/card_20.png'], label: 'No. 20 瓦尔基里蜜酿', dimensions: '512×768', kind: 'image' },
    card_21: { id: 'card_21', path: './assets/cards/card_21.jpg', altPaths: ['./assets/cards/card_21.png'], label: 'No. 21 奥丁独眼秘汤', dimensions: '512×768', kind: 'image' },
    card_22: { id: 'card_22', path: './assets/cards/card_22.jpg', altPaths: ['./assets/cards/card_22.png'], label: 'No. 22 虹桥折光镜', dimensions: '512×768', kind: 'image' },
    card_23: { id: 'card_23', path: './assets/cards/card_23.jpg', altPaths: ['./assets/cards/card_23.png'], label: 'No. 23 醒酒冰盐轻敲', dimensions: '512×768', kind: 'image' },
    card_spark: { id: 'card_spark', path: './assets/cards/card_spark.jpg', altPaths: ['./assets/cards/card_spark.png'], label: '衍生 · 静电火花', dimensions: '512×768', kind: 'image' },
    card_dregs: { id: 'card_dregs', path: './assets/cards/card_13.jpg', altPaths: ['./assets/cards/card_13.png', './assets/cards/card_dregs.png'], label: 'No. 13 浊酒残渣', dimensions: '512×768', kind: 'image' },
    curse_01: { id: 'curse_01', path: './assets/cards/curse_01.jpg', altPaths: ['./assets/cards/curse_01.png'], label: '诅咒 · 宿醉耳鸣', dimensions: '512×768', kind: 'image' },
    curse_02: { id: 'curse_02', path: './assets/cards/curse_02.jpg', altPaths: ['./assets/cards/curse_02.png'], label: '诅咒 · 雷毒反噬', dimensions: '512×768', kind: 'image' },
    curse_03: { id: 'curse_03', path: './assets/cards/curse_03.jpg', altPaths: ['./assets/cards/curse_03.png'], label: '诅咒 · 锈蚀神血', dimensions: '512×768', kind: 'image' },
  },
  scroll: {
    panel01Ragnarok: {
      id: 'scroll_panel_01_ragnarok',
      path: './assets/scroll/scroll_panel_01_ragnarok.png',
      altPaths: ['./assets/scroll/scroll_panel_01_ragnarok.jpg'],
      label: '第1幕：方舟焚神计划',
      dimensions: '21:9 超宽幅版画',
      kind: 'image',
    },
    panel02Corruption: {
      id: 'scroll_panel_02_corruption',
      path: './assets/scroll/scroll_panel_02_corruption.png',
      altPaths: ['./assets/scroll/scroll_panel_02_corruption.jpg'],
      label: '第2幕：粉碎彩虹桥与虚无侵蚀',
      dimensions: '21:9 超宽幅版画',
      kind: 'image',
    },
    panel03Tavern: {
      id: 'scroll_panel_03_tavern',
      path: './assets/scroll/scroll_panel_03_tavern.png',
      altPaths: ['./assets/scroll/scroll_panel_03_tavern.jpg'],
      label: '第3幕：退守归墟酒馆',
      dimensions: '21:9 超宽幅版画',
      kind: 'image',
    },
  },
  audio: {
    bgmTavern: './assets/audio/bgm_tavern.mp3',
    bgmBattle: './assets/audio/bgm_battle.mp3',
    bgmRift: './assets/audio/bgm_rift.mp3',
    voiceThor00: './assets/audio/voice_thor_00.mp3',
    voiceThor01: './assets/audio/voice_thor_01.mp3',
    voiceThor02: './assets/audio/voice_thor_02.mp3',
    voiceThor03: './assets/audio/voice_thor_03.mp3',
  },
  videos: {
    introTransform: {
      id: 'intro_transform',
      path: './assets/videos/intro_transform.mp4',
      label: '常态索尔暴走接心魔降临开幕视频',
      dimensions: '1920×1080 MP4',
      kind: 'video',
    },
    demonIdle: {
      id: 'demon_idle',
      path: './assets/videos/demon_idle.mp4',
      label: '心魔常态循环视频',
      dimensions: '960×720 MP4 Loop',
      kind: 'video',
    },
    demonRage: {
      id: 'demon_rage',
      path: './assets/videos/demon_rage.mp4',
      label: '心魔狂暴循环视频',
      dimensions: '960×720 MP4 Loop',
      kind: 'video',
    },
    demonAttackCombo: {
      id: 'demon_attack_combo',
      path: './assets/videos/demon_attack_combo.mp4',
      label: 'Boss 回合1 雷电连砸视频',
      dimensions: '1920×1080 MP4',
      kind: 'video',
    },
    demonChargeBrew: {
      id: 'demon_charge_brew',
      path: './assets/videos/demon_charge_brew.mp4',
      label: 'Boss 回合2 暴风酗酒视频',
      dimensions: '1920×1080 MP4',
      kind: 'video',
    },
    demonUltimate: {
      id: 'demon_ultimate',
      path: './assets/videos/demon_ultimate.mp4',
      label: 'Boss 回合3 诸神黄昏之雷视频',
      dimensions: '1920×1080 MP4',
      kind: 'video',
    },
  },
} as const;

export type VideoAssetKey = keyof typeof ASSETS_MANIFEST.videos;

const resolvedUrlCache = new Map<string, Promise<string | null>>();

async function checkSinglePath(url: string, kind: 'image' | 'video'): Promise<boolean> {
  try {
    const res = await fetch(url, { method: 'HEAD' });
    if (!res.ok) return false;
    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    if (kind === 'video') {
      return contentType.startsWith('video/') || contentType === 'application/octet-stream';
    }
    return contentType.startsWith('image/');
  } catch {
    return false;
  }
}

/**
 * Resolves the first existing file URL among `spec.path` and `spec.altPaths`.
 * Returns `null` if none exist yet.
 */
export function resolveAssetUrl(spec: AssetSpec): Promise<string | null> {
  if (resolvedUrlCache.has(spec.id)) {
    return resolvedUrlCache.get(spec.id)!;
  }

  const candidates = [spec.path, ...(spec.altPaths ?? [])];
  const probe = (async () => {
    for (const url of candidates) {
      if (await checkSinglePath(url, spec.kind)) {
        return url;
      }
    }
    return null;
  })();

  resolvedUrlCache.set(spec.id, probe);
  return probe;
}

export async function probeAssetExists(spec: AssetSpec): Promise<boolean> {
  return (await resolveAssetUrl(spec)) !== null;
}
