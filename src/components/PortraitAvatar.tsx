import React, { useEffect, useState } from 'react';
import {
  getProcessedCh4PortraitDataUrl,
  getProcessedGreenScreenCustomPortraitUrl,
  getProcessedGreenScreenPortraitUrl,
  getProcessedMagentaPortraitUrl,
  getProcessedPortraitSet,
  subscribeProcessedAssets,
} from '../canvas/spriteProcessor';
import {
  ALFEA_SPECIALISTS_ASSETS,
  CH4_SCENE1_ASSETS,
  CHAPTER5_ASSETS,
  CHAPTER7_ASSETS,
  CHARACTER_ASSETS,
  HIKAWA_TEMPLE_ASSETS,
  KUNZITE_ASSETS,
  MAGIX_MONSTERS_ASSETS,
} from '../config/assetRegistry';
import { CHAPTER5_SPRITE_RECTS } from '../game/chapter5';
import { CHAPTER7_GENERALS_RECTS } from '../game/chapter7';
import {
  KUNZITE_GRID_COLS,
  KUNZITE_GRID_ROWS,
  KUNZITE_PORTRAIT_CELL_INDEX,
  KUNZITE_SHEET_CACHE_KEY,
} from '../game/kunziteAssets';
import { CROWN_BASEMENT_ASSETS } from '../game/crownBasement';
import type { PortraitMood } from '../game/types';

interface PortraitAvatarProps {
  templateId: string;
  name: string;
  className?: string;
  useCutIn?: boolean;
  mood?: PortraitMood;
}

export const PortraitAvatar: React.FC<PortraitAvatarProps> = ({
  templateId,
  name,
  className = 'w-full h-full',
  useCutIn = false,
  mood = 'neutral',
}) => {
  const asset = CHARACTER_ASSETS[templateId] ?? CHARACTER_ASSETS.galaxia;
  const resolvedMood: PortraitMood = useCutIn ? 'cutin' : mood;
  const [, setAssetVersion] = useState(0);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [templateId, resolvedMood]);

  const isMayumi = templateId === 'mayumi_osaka';
  const hasAutoPortrait =
    templateId === 'zenith_drone' || templateId === 'zenith_robot';

  const hasGreenScreenPortrait =
    templateId === 'minako_civil' ||
    templateId === 'rei_civil' ||
    templateId === 'sailor_mars' ||
    templateId === 'musa_civil' ||
    templateId === 'musa_winx' ||
    templateId === 'jadeite' ||
    templateId === 'minotauro_magix' ||
    templateId === 'faragonda' ||
    templateId === 'griselda' ||
    templateId === 'sky' ||
    templateId === 'brandon' ||
    templateId === 'timmy' ||
    templateId === 'riven' ||
    templateId === 'troll_pantano' ||
    templateId === 'gargula_torre' ||
    templateId === 'guardiao_pantano' ||
    templateId === 'nephrite' ||
    templateId === 'mirta' ||
    templateId === 'zoisite' ||
    templateId === 'kunzite';

  useEffect(() => {
    if (!asset.portraitGridUrl && !hasAutoPortrait && !isMayumi && !hasGreenScreenPortrait) return;
    return subscribeProcessedAssets(() => {
      setAssetVersion((v) => v + 1);
    });
  }, [asset.portraitGridUrl, hasAutoPortrait, isMayumi, hasGreenScreenPortrait]);

  const p = asset.palette;

  if (isMayumi && !imgError) {
    // Bottom-left [2] = confused/dizzy HD portrait; bottom-right [3] = possessed HD portrait
    const mayumiIdx = resolvedMood === 'damage' || resolvedMood === 'battle' ? 3 : 2;
    const mayumiUrl = getProcessedCh4PortraitDataUrl(
      'ch4_mayumi_possession',
      CH4_SCENE1_ASSETS.mayumiOsakaPossessionUrl,
      2,
      2,
      mayumiIdx
    );
    if (mayumiUrl) {
      return (
        <div
          className={`${className} relative overflow-hidden flex items-end justify-center`}
          style={{
            background:
              mayumiIdx === 3
                ? 'radial-gradient(circle at 50% 35%, rgba(168,85,247,0.48) 0%, rgba(46,16,101,0.92) 70%, #070917 100%)'
                : 'radial-gradient(circle at 50% 35%, rgba(196,181,253,0.42) 0%, rgba(30,27,75,0.88) 70%, #070917 100%)',
          }}
        >
          <img
            src={mayumiUrl}
            alt={name}
            onError={() => setImgError(true)}
            className="w-full h-full object-cover object-top"
          />
        </div>
      );
    }
  }

  const processedGrid =
    asset.portraitGridUrl || hasAutoPortrait
      ? getProcessedPortraitSet(templateId, asset.portraitGridUrl)
      : null;

  if (processedGrid && !imgError) {
    const quadrantUrl = processedGrid[resolvedMood] ?? processedGrid.neutral;
    const isCutInMood = resolvedMood === 'cutin';
    const hasNativeNavyBackdrop =
      templateId === 'ami_civil' ||
      templateId === 'sailor_mercury' ||
      templateId === 'tecna_winx' ||
      templateId === 'tecna_civil' ||
      templateId === 'makoto_civil' ||
      templateId === 'mamoru_civil' ||
      templateId === 'classroom_haruna';
    const needsCutInBackdrop =
      templateId === 'bunny_civil' ||
      templateId === 'ikuko' ||
      templateId === 'luna' ||
      templateId === 'luna_clean' ||
      templateId === 'stella_civil' ||
      templateId === 'sailor_moon';
    return (
      <div
        className={`${className} relative overflow-hidden flex items-end justify-center`}
        style={
          hasNativeNavyBackdrop
            ? { background: '#070B1E' }
            : isCutInMood && !needsCutInBackdrop
            ? undefined
            : {
                background: `radial-gradient(circle at 50% 35%, ${p.aura}4D 0%, ${p.secondary}CC 68%, #070917 100%)`,
              }
        }
      >
        <img
          src={quadrantUrl}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className={`w-full h-full object-cover ${
            isCutInMood ? 'object-center' : 'object-top'
          }`}
        />
      </div>
    );
  }

  const imgUrl = useCutIn ? asset.cutInUrl || asset.portraitUrl : asset.portraitUrl;

  if (imgUrl && !imgError) {
    return (
      <img
        src={imgUrl}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`${className} object-cover object-top`}
      />
    );
  }

  // Fallback portrait cropped cleanly from the uploaded green-screen sheet when Minako's 2x2 portrait file isn't present
  if (templateId === 'minako_civil') {
    const col = resolvedMood === 'battle' || resolvedMood === 'cutin' ? 3 : 2;
    const minakoFallbackUrl = getProcessedGreenScreenPortraitUrl(
      'cb_sheet1',
      CROWN_BASEMENT_ASSETS.sheet1Url,
      4,
      4,
      0,
      col
    );
    if (minakoFallbackUrl) {
      return (
        <div
          className={`${className} relative overflow-hidden flex items-end justify-center`}
          style={{
            background: `radial-gradient(circle at 50% 35%, ${p.aura}55 0%, ${p.primary}CC 70%, #070917 100%)`,
          }}
        >
          <img
            src={minakoFallbackUrl}
            alt={name}
            className="w-full h-full object-cover object-center pixelated"
          />
        </div>
      );
    }
  }

  // Fallback portraits cropped cleanly from the Hikawa Temple wing-safe green-screen sheets
  const hikawaPortraitMap: Record<
    string,
    { key: string; url: string; rows: number; cols: number; row: number; col: number }
  > = {
    rei_civil: {
      key: 'hikawa_heroes',
      url: HIKAWA_TEMPLE_ASSETS.heroesSheetUrl,
      rows: 4,
      cols: 4,
      row: 0,
      col: resolvedMood === 'battle' || resolvedMood === 'cutin' ? 3 : 0,
    },
    sailor_mars: {
      key: 'hikawa_heroes',
      url: HIKAWA_TEMPLE_ASSETS.heroesSheetUrl,
      rows: 4,
      cols: 4,
      row: 1,
      col: resolvedMood === 'battle' || resolvedMood === 'cutin' ? 2 : 0,
    },
    musa_civil: {
      key: 'hikawa_heroes',
      url: HIKAWA_TEMPLE_ASSETS.heroesSheetUrl,
      rows: 4,
      cols: 4,
      row: 2,
      col: resolvedMood === 'battle' || resolvedMood === 'cutin' ? 3 : 0,
    },
    musa_winx: {
      key: 'hikawa_heroes',
      url: HIKAWA_TEMPLE_ASSETS.heroesSheetUrl,
      rows: 4,
      cols: 4,
      row: 3,
      col: resolvedMood === 'battle' || resolvedMood === 'cutin' ? 2 : 0,
    },
    jadeite: {
      key: 'hikawa_bosses',
      url: HIKAWA_TEMPLE_ASSETS.bossesSheetUrl,
      rows: 2,
      cols: 4,
      row: 0,
      col: resolvedMood === 'battle' || resolvedMood === 'cutin' ? 2 : 0,
    },
    minotauro_magix: {
      key: 'hikawa_bosses',
      url: HIKAWA_TEMPLE_ASSETS.bossesSheetUrl,
      rows: 2,
      cols: 4,
      row: 1,
      col: resolvedMood === 'battle' || resolvedMood === 'cutin' ? 2 : 0,
    },
    faragonda: {
      key: 'alfea_staff',
      url: ALFEA_SPECIALISTS_ASSETS.alfeaStaffSheetUrl,
      rows: 2,
      cols: 4,
      row: 0,
      col: resolvedMood === 'battle' || resolvedMood === 'cutin' ? 3 : 0,
    },
    griselda: {
      key: 'alfea_staff',
      url: ALFEA_SPECIALISTS_ASSETS.alfeaStaffSheetUrl,
      rows: 2,
      cols: 4,
      row: 1,
      col: resolvedMood === 'battle' || resolvedMood === 'cutin' ? 2 : 0,
    },
    sky: {
      key: 'specialists',
      url: ALFEA_SPECIALISTS_ASSETS.specialistsSheetUrl,
      rows: 4,
      cols: 3,
      row: 0,
      col: resolvedMood === 'battle' || resolvedMood === 'cutin' ? 1 : 0,
    },
    brandon: {
      key: 'specialists',
      url: ALFEA_SPECIALISTS_ASSETS.specialistsSheetUrl,
      rows: 4,
      cols: 3,
      row: 1,
      col: resolvedMood === 'battle' || resolvedMood === 'cutin' ? 1 : 0,
    },
    timmy: {
      key: 'specialists',
      url: ALFEA_SPECIALISTS_ASSETS.specialistsSheetUrl,
      rows: 4,
      cols: 3,
      row: 2,
      col: resolvedMood === 'battle' || resolvedMood === 'cutin' ? 1 : 0,
    },
    riven: {
      key: 'specialists',
      url: ALFEA_SPECIALISTS_ASSETS.specialistsSheetUrl,
      rows: 4,
      cols: 3,
      row: 3,
      col: resolvedMood === 'battle' || resolvedMood === 'cutin' ? 1 : 0,
    },
    troll_pantano: {
      key: 'magix_monsters',
      url: MAGIX_MONSTERS_ASSETS.sheetUrl,
      rows: 3,
      cols: 4,
      row: 0,
      col: resolvedMood === 'battle' || resolvedMood === 'cutin' ? 2 : 0,
    },
    gargula_torre: {
      key: 'magix_monsters',
      url: MAGIX_MONSTERS_ASSETS.sheetUrl,
      rows: 3,
      cols: 4,
      row: 1,
      col: resolvedMood === 'battle' || resolvedMood === 'cutin' ? 2 : 0,
    },
    guardiao_pantano: {
      key: 'magix_monsters',
      url: MAGIX_MONSTERS_ASSETS.sheetUrl,
      rows: 3,
      cols: 4,
      row: 2,
      col: resolvedMood === 'battle' || resolvedMood === 'cutin' ? 2 : 0,
    },
  };
  const hikawaSpec = hikawaPortraitMap[templateId];
  if (hikawaSpec) {
    const portraitUrl = getProcessedGreenScreenPortraitUrl(
      hikawaSpec.key,
      hikawaSpec.url,
      hikawaSpec.rows,
      hikawaSpec.cols,
      hikawaSpec.row,
      hikawaSpec.col,
      true
    );
    if (portraitUrl) {
      return (
        <div
          className={`${className} relative overflow-hidden flex items-end justify-center`}
          style={{
            background: `radial-gradient(circle at 50% 35%, ${p.aura}55 0%, ${p.primary}CC 70%, #070917 100%)`,
          }}
        >
          <img
            src={portraitUrl}
            alt={name}
            className="w-full h-full object-cover object-center pixelated"
          />
        </div>
      );
    }
  }

  if (templateId === 'nephrite') {
    const frameIndex = resolvedMood === 'battle' || resolvedMood === 'cutin' ? 2 : 0;
    const nephritePortrait = getProcessedGreenScreenCustomPortraitUrl(
      'chapter5_sheet',
      CHAPTER5_ASSETS.sheetUrl,
      CHAPTER5_SPRITE_RECTS,
      frameIndex,
      true
    );
    if (nephritePortrait) {
      return (
        <div
          className={`${className} relative overflow-hidden flex items-end justify-center`}
          style={{
            background: `radial-gradient(circle at 50% 35%, ${p.aura}55 0%, ${p.primary}CC 70%, #070917 100%)`,
          }}
        >
          <img
            src={nephritePortrait}
            alt={name}
            className="w-full h-full object-cover object-center pixelated"
          />
        </div>
      );
    }
  }

  if (templateId === 'mirta') {
    const col = resolvedMood === 'battle' || resolvedMood === 'cutin' ? 2 : 0;
    const mirtaPortrait = getProcessedGreenScreenPortraitUrl(
      'ch7_mirta',
      CHAPTER7_ASSETS.mirtaSheetUrl,
      3,
      4,
      0,
      col,
      true
    );
    if (mirtaPortrait) {
      return (
        <div
          className={`${className} relative overflow-hidden flex items-end justify-center`}
          style={{
            background: `radial-gradient(circle at 50% 35%, ${p.aura}55 0%, ${p.primary}CC 70%, #070917 100%)`,
          }}
        >
          <img
            src={mirtaPortrait}
            alt={name}
            className="w-full h-full object-cover object-center pixelated"
          />
        </div>
      );
    }
  }

  if (templateId === 'kunzite') {
    const kunzitePortrait = getProcessedMagentaPortraitUrl(
      KUNZITE_SHEET_CACHE_KEY,
      KUNZITE_ASSETS.spriteSheetUrl,
      KUNZITE_GRID_ROWS,
      KUNZITE_GRID_COLS,
      KUNZITE_PORTRAIT_CELL_INDEX,
      0.06
    );
    if (kunzitePortrait) {
      return (
        <div
          className={`${className} relative overflow-hidden flex items-center justify-center`}
          style={{
            background: `radial-gradient(circle at 50% 35%, ${p.aura}55 0%, ${p.secondary}CC 75%, #070917 100%)`,
          }}
        >
          <img
            src={kunzitePortrait}
            alt={name}
            className="w-full h-full object-cover object-top"
          />
        </div>
      );
    }
  }

  if (templateId === 'zoisite' || templateId === 'kunzite') {
    const base = templateId === 'zoisite' ? 0 : 4;
    const frameIndex = resolvedMood === 'battle' || resolvedMood === 'cutin' ? base + 2 : base;
    const genPortrait = getProcessedGreenScreenCustomPortraitUrl(
      'ch7_generals',
      CHAPTER7_ASSETS.generalsSheetUrl,
      CHAPTER7_GENERALS_RECTS,
      frameIndex,
      true
    );
    if (genPortrait) {
      return (
        <div
          className={`${className} relative overflow-hidden flex items-end justify-center`}
          style={{
            background: `radial-gradient(circle at 50% 35%, ${p.aura}55 0%, ${p.primary}CC 70%, #070917 100%)`,
          }}
        >
          <img
            src={genPortrait}
            alt={name}
            className="w-full h-full object-cover object-center pixelated"
          />
        </div>
      );
    }
  }

  // Retrato vetorial HD estilizado limpo para personagens sem imagem externa configurada
  return (
    <div
      className={`${className} relative overflow-hidden flex items-end justify-center`}
      style={{
        background: `radial-gradient(circle at 50% 30%, ${p.aura}44 0%, ${p.secondary} 65%, #070917 100%)`,
      }}
      aria-label={`Retrato de ${name}`}
    >
      <svg
        viewBox="0 0 120 120"
        className="w-full h-full"
        role="img"
        aria-label={name}
      >
        <defs>
          <radialGradient id={`glow-${templateId}`} cx="50%" cy="35%" r="55%">
            <stop offset="0%" stopColor={p.aura} stopOpacity="0.55" />
            <stop offset="100%" stopColor={p.secondary} stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="60" cy="46" r="46" fill={`url(#glow-${templateId})`} />
        {/* Estrelas sutis de fundo */}
        <circle cx="22" cy="24" r="1.5" fill={p.accent} opacity="0.8" />
        <circle cx="98" cy="28" r="1.8" fill="#FFFFFF" opacity="0.7" />
        <circle cx="88" cy="78" r="1.2" fill={p.accent} opacity="0.7" />

        {/* Cabelo de fundo */}
        <path
          d="M28 52 C24 82 28 112 36 120 L84 120 C92 112 96 82 92 52 C90 26 78 16 60 16 C42 16 30 26 28 52 Z"
          fill={p.hair}
        />

        {/* Ombros / Traje */}
        <path
          d="M18 120 C22 92 38 84 60 84 C82 84 98 92 102 120 Z"
          fill={p.primary}
          stroke={p.accent}
          strokeWidth="2"
        />
        <path d="M46 86 L60 104 L74 86 Z" fill={p.secondary} />
        <circle cx="60" cy="96" r="5" fill={p.accent} />

        {/* Pescoço e rosto */}
        <rect x="53" y="70" width="14" height="16" rx="6" fill={p.skin} />
        <path
          d="M39 48 C39 68 48 78 60 78 C72 78 81 68 81 48 C81 30 72 24 60 24 C48 24 39 30 39 48 Z"
          fill={p.skin}
        />

        {/* Olhos anime expressivos */}
        <ellipse cx="50" cy="52" rx="4.2" ry="5" fill="#0F172A" />
        <ellipse cx="70" cy="52" rx="4.2" ry="5" fill="#0F172A" />
        <circle cx="50" cy="53" r="2.6" fill={p.aura} />
        <circle cx="70" cy="53" r="2.6" fill={p.aura} />
        <circle cx="48.5" cy="50" r="1.4" fill="#FFFFFF" />
        <circle cx="68.5" cy="50" r="1.4" fill="#FFFFFF" />

        {/* Sobrancelhas e sorriso */}
        <path
          d="M44 44 Q50 41 55 44"
          stroke={p.hair}
          strokeWidth="2"
          fill="none"
          strokeLinecap="round"
        />
        <path
          d="M65 44 Q70 41 76 44"
          stroke={p.hair}
          strokeWidth="2"
          fill="none"
          strokeLinecap="round"
        />
        <path
          d={
            asset.archetype === 'witch' || asset.archetype === 'boss'
              ? 'M54 66 Q60 63 66 66'
              : 'M54 65 Q60 69 66 65'
          }
          stroke="#9F1239"
          strokeWidth="1.8"
          fill="none"
          strokeLinecap="round"
        />

        {/* Franja e tiara */}
        <path
          d="M36 45 C40 24 52 20 60 20 C68 20 80 24 84 45 C76 34 68 32 60 39 C52 32 44 34 36 45 Z"
          fill={p.hair}
        />
        <path
          d="M47 32 L60 24 L73 32 L60 35 Z"
          fill={p.accent}
          stroke="#FFFFFF"
          strokeWidth="0.8"
        />
      </svg>
    </div>
  );
};
