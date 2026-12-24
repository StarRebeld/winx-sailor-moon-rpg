import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Compass,
  Play,
  RotateCcw,
  Settings,
  Sparkles,
  Swords,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { FullscreenToggleButton } from './FullscreenToggleButton';
import {
  getProcessedMascotsSheet,
  getProcessedTitleLogo,
  subscribeProcessedAssets,
} from '../canvas/spriteProcessor';
import { TITLE_ASSETS } from '../config/assetRegistry';
import type { SavedGameState } from '../game/types';
import { EconomyIcon } from './EconomyIcon';
import { MenuMascot } from './MenuMascot';

function getSavedGameSummary(saved: SavedGameState): {
  chapterLabel: string;
  level: number | null;
  coins: number | null;
} {
  let chapterLabel = 'Prólogo';
  const scene = saved.exploration?.scene;

  if (saved.chapter6Completed) {
    chapterLabel =
      (saved.lightKeysCount ?? 0) >= 3
        ? 'Torre Nebulosa · 3/3 Chaves'
        : 'Cap. 6 · Exploração Livre';
  } else if (saved.chapter5Completed) {
    chapterLabel = 'Cap. 6 · Tóquio & Magix';
  } else if (saved.overworldUnlocked) {
    chapterLabel = 'Cap. 5 · Exploração Livre';
  } else if (scene) {
    switch (scene) {
      case '1a_quarto':
      case '1b_terreo':
        chapterLabel = 'Cap. 1 · Casa da Bunny';
        break;
      case '2a_tokyo':
        chapterLabel = 'Cap. 1 · Tóquio';
        break;
      case '2d_praca':
        chapterLabel = 'Cap. 1 · Praça';
        break;
      case '2e_escola':
      case '3a_sala':
        chapterLabel = 'Cap. 1 · Escola Juuban';
        break;
      case '4a_zenite':
      case '4b_zenite':
        chapterLabel = 'Cap. 2 · Zênite';
        break;
      case '3b_hall':
      case '3b_corredor_1f':
      case '3b_corredor_2f':
      case '3c_patio':
      case '3d_telhado':
        chapterLabel = 'Cap. 3 · Escola Juuban';
        break;
      case '5a_centro':
        chapterLabel = 'Cap. 3 · Centro';
        break;
      case '5b_crown':
        chapterLabel = 'Cap. 3 · Salão Crown';
        break;
      case '5c_base':
        chapterLabel = 'Cap. 3 · Base Secreta';
        break;
      case '4_1_telhado_noturno':
        chapterLabel = 'Cap. 4 · Telhado Noturno';
        break;
      default:
        chapterLabel = 'Campanha';
        break;
    }
  } else if (saved.isCh4Scene1Battle || saved.mapId === 'telhado_noturno_ch4') {
    chapterLabel = 'Cap. 4 · Telhado Noturno';
  } else if (saved.isRooftopBattle || saved.mapId === 'escola_telhado_battle') {
    chapterLabel = 'Cap. 3 · Telhado';
  } else if (saved.isZenithBattle || saved.mapId === 'plataforma_zenite_battle') {
    chapterLabel = 'Cap. 2 · Zênite';
  } else if (saved.isPlazaBattle || saved.mapId === 'praca_comercial_battle') {
    chapterLabel = 'Cap. 1 · Praça';
  } else if (saved.isTokyoBattle || saved.mapId === 'rua_toquio_battle') {
    chapterLabel = 'Cap. 1 · Tóquio';
  } else if (saved.isPrologueBattle) {
    chapterLabel = 'Prólogo · Arena';
  } else if (saved.prologueCompleted) {
    chapterLabel = 'Cap. 1 · Campanha';
  }

  let level: number | null = null;
  if (saved.heroProgress) {
    const levels = Object.values(saved.heroProgress)
      .map((entry) => entry?.level)
      .filter((lv): lv is number => typeof lv === 'number' && Number.isFinite(lv) && lv >= 1);
    if (levels.length > 0) {
      level = Math.max(...levels);
    }
  }

  const coins =
    typeof saved.coins === 'number' && Number.isFinite(saved.coins) && saved.coins >= 0
      ? Math.floor(saved.coins)
      : null;

  return { chapterLabel, level, coins };
}

export interface TitleSceneShortcut {
  id: string;
  label: string;
  subtitle: string;
  kind: 'story' | 'battle';
  onSelect: () => void;
}

interface TitleScreenProps {
  hasSave: boolean;
  savedGame?: SavedGameState | null;
  bgmEnabled: boolean;
  onStartPrologue: () => void;
  onContinue: () => void;
  onOpenGallery: () => void;
  onOpenSettings: () => void;
  onToggleAudio: () => void;
  sceneShortcuts: TitleSceneShortcut[];
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  hasSave,
  savedGame = null,
  bgmEnabled,
  onStartPrologue,
  onContinue,
  onOpenGallery,
  onOpenSettings,
  onToggleAudio,
  sceneShortcuts,
}) => {
  const saveSummary = hasSave && savedGame ? getSavedGameSummary(savedGame) : null;
  const [bgError, setBgError] = useState(false);
  const [showSceneSelect, setShowSceneSelect] = useState(false);
  const [logoCanvas, setLogoCanvas] = useState<HTMLCanvasElement | null>(() =>
    getProcessedTitleLogo(TITLE_ASSETS.logoUrl)
  );
  const [hasSplitPixies, setHasSplitPixies] = useState<boolean>(() => {
    const s = getProcessedMascotsSheet(TITLE_ASSETS.mascotsSheetUrl);
    return Boolean(s?.lockette && s?.amore);
  });
  const logoDisplayRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const sync = () => {
      const nextLogo = getProcessedTitleLogo(TITLE_ASSETS.logoUrl);
      if (nextLogo) setLogoCanvas(nextLogo);
      const nextMascots = getProcessedMascotsSheet(TITLE_ASSETS.mascotsSheetUrl);
      if (nextMascots) {
        setHasSplitPixies(Boolean(nextMascots.lockette && nextMascots.amore));
      }
    };
    sync();
    return subscribeProcessedAssets(sync);
  }, []);

  useEffect(() => {
    if (!logoCanvas || !logoDisplayRef.current) return;
    const out = logoDisplayRef.current;
    out.width = logoCanvas.width;
    out.height = logoCanvas.height;
    const ctx = out.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, out.width, out.height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(logoCanvas, 0, 0);
  }, [logoCanvas]);

  const stardust = useMemo(
    () =>
      Array.from({ length: 24 }, (_, i) => ({
        id: i,
        left: `${(i * 37 + 9) % 94 + 3}%`,
        top: `${(i * 23 + 7) % 80 + 4}%`,
        size: i % 4 === 0 ? 4 : i % 2 === 0 ? 3 : 2,
        duration: `${2.8 + (i % 5) * 0.7}s`,
        delay: `${(i % 7) * 0.45}s`,
        color:
          i % 3 === 0 ? '#FEF08A' : i % 3 === 1 ? '#F9A8D4' : '#E0F2FE',
      })),
    []
  );

  const petals = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => ({
        id: i,
        left: `${(i * 19 + 8) % 96}%`,
        width: 8 + (i % 4) * 2.5,
        height: 5 + (i % 3) * 1.8,
        duration: `${7.5 + (i % 5) * 1.8}s`,
        delay: `${-(i * 1.4)}s`,
      })),
    []
  );

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#060714] select-none">
      {/* 1. Arte 16:9 Crossover (Sailor Moon à esquerda, Bloom e Stella à direita, terraço livre ao centro) */}
      {!bgError ? (
        <img
          src={TITLE_ASSETS.backdropUrl}
          alt="Sailor Moon, Bloom e Stella reunidas sob a lua e o pôr do sol mágico"
          referrerPolicy="no-referrer"
          onError={() => setBgError(true)}
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
      ) : (
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 72% 32%, #9D4EDD 0%, #1E1B4B 52%, #060714 100%)',
          }}
        />
      )}

      {/* 2. Raios de luz celestiais respirando suavemente */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div
          className="absolute -top-[30%] left-[22%] w-[30%] h-[130%] animate-light-rays"
          style={{
            background:
              'linear-gradient(180deg, rgba(254, 249, 195, 0.34) 0%, rgba(251, 191, 36, 0.08) 45%, rgba(255,255,255,0) 78%)',
          }}
        />
        <div
          className="absolute -top-[28%] right-[16%] w-[26%] h-[125%] animate-light-rays"
          style={{
            animationDelay: '2.4s',
            background:
              'linear-gradient(180deg, rgba(253, 224, 71, 0.30) 0%, rgba(244, 114, 182, 0.09) 48%, rgba(255,255,255,0) 80%)',
          }}
        />
      </div>

      {/* 3. Poeira estelar flutuante & pétalas de sakura caindo */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {stardust.map((s) => (
          <span
            key={s.id}
            className="absolute rounded-full animate-stardust-drift"
            style={{
              left: s.left,
              top: s.top,
              width: `${s.size}px`,
              height: `${s.size}px`,
              backgroundColor: s.color,
              boxShadow: `0 0 9px ${s.color}`,
              animationDuration: s.duration,
              animationDelay: s.delay,
            }}
          />
        ))}
        {petals.map((p) => (
          <span
            key={p.id}
            className="absolute -top-6 rounded-tl-full rounded-br-full animate-sakura-fall opacity-80"
            style={{
              left: p.left,
              width: `${p.width}px`,
              height: `${p.height}px`,
              background:
                'linear-gradient(135deg, #FCE7F3 0%, #F9A8D4 60%, #F472B6 100%)',
              boxShadow: '0 0 6px rgba(249, 168, 212, 0.45)',
              animationDuration: p.duration,
              animationDelay: p.delay,
            }}
          />
        ))}
      </div>

      {/* Vinheta sutil inferior para destacar o terraço sem escurecer as heroínas */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse at 50% 78%, rgba(8,10,28,0.22) 0%, rgba(6,7,20,0.06) 48%, rgba(6,7,20,0.28) 100%)',
        }}
      />

      {/* Botões utilitários discretos no canto superior direito */}
      <div className="absolute top-[clamp(6px,1.4cqh,12px)] right-[clamp(8px,1.4cqw,14px)] z-30 flex items-center gap-1.5">
        <button
          type="button"
          onClick={onOpenGallery}
          aria-label="Abrir galeria de personagens"
          className="h-[clamp(30px,5.5cqh,38px)] px-3 rounded-lg bg-[#0B102B]/88 hover:bg-[#192356] border border-[#E5C97B]/50 text-amber-100 text-[clamp(13px,2.05cqh,14.5px)] font-semibold flex items-center gap-1.5 cursor-pointer shadow backdrop-blur-sm transition-colors"
        >
          <BookOpen className="w-4 h-4 text-amber-300 shrink-0" />
          <span className="hidden sm:inline">Galeria</span>
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Abrir configurações"
          className="h-[clamp(30px,5.5cqh,38px)] w-[clamp(30px,5.5cqh,38px)] rounded-lg bg-[#0B102B]/88 hover:bg-[#192356] border border-[#E5C97B]/50 text-amber-100 flex items-center justify-center cursor-pointer shadow backdrop-blur-sm transition-colors"
        >
          <Settings className="w-4 h-4 text-amber-300" />
        </button>

        <button
          type="button"
          onClick={onToggleAudio}
          aria-label={bgmEnabled ? 'Silenciar música e efeitos' : 'Ativar música e efeitos'}
          className="h-[clamp(30px,5.5cqh,38px)] px-2.5 rounded-lg bg-[#0B102B]/88 hover:bg-[#192356] border border-[#E5C97B]/50 text-amber-100 flex items-center gap-1 text-[clamp(13px,2.05cqh,14.5px)] font-semibold cursor-pointer shadow backdrop-blur-sm transition-colors"
        >
          {bgmEnabled ? (
            <Volume2 className="w-4 h-4 text-amber-300 shrink-0" />
          ) : (
            <VolumeX className="w-4 h-4 text-slate-400 shrink-0" />
          )}
        </button>

        <FullscreenToggleButton
          className="h-[clamp(30px,5.5cqh,38px)] w-[clamp(30px,5.5cqh,38px)] rounded-lg bg-[#0B102B]/88 hover:bg-[#192356] border border-[#E5C97B]/50 text-amber-100 flex items-center justify-center cursor-pointer shadow backdrop-blur-sm transition-colors"
          iconClassName="w-4 h-4 text-amber-300 shrink-0"
        />
      </div>

      {/* 4. Emblema Combinado no Topo Central (y ~ 5% a 39%) + Mini Pixies Lockette & Amore */}
      <header className="absolute inset-x-0 top-[4.5%] z-20 flex items-center justify-center pointer-events-none px-[clamp(16px,5cqw,60px)]">
        <div className="relative flex items-center justify-center max-w-[clamp(270px,54cqw,620px)] w-full">
          {/* Pixies flutuantes ao lado superior esquerdo do logo */}
          {hasSplitPixies && (
            <div className="absolute -left-[clamp(30px,5.6cqw,72px)] top-[clamp(2px,3cqh,26px)] w-[clamp(38px,6.8cqw,82px)] h-[clamp(48px,9.6cqh,104px)] animate-pixie-flutter">
              <MenuMascot
                kind="lockette"
                fps={3.1}
                showSparkles
                alt="Pixie Lockette flutuando"
                className="w-full h-full"
              />
            </div>
          )}

          {/* Logo oficial limpo (fundo branco removido) com pulso dourado */}
          <div className="w-full h-[clamp(80px,31cqh,238px)] flex items-center justify-center animate-logo-glow">
            {logoCanvas ? (
              <canvas
                ref={logoDisplayRef}
                aria-label="Winx x Sailor Moon: Destruição de Dimensões!"
                className="max-w-full max-h-full w-auto h-full object-contain"
              />
            ) : (
              <div className="text-center">
                <h1 className="font-display text-[clamp(22px,5.4cqh,42px)] font-extrabold text-amber-100 drop-shadow-[0_4px_18px_rgba(250,204,21,0.55)]">
                  Winx <span className="text-pink-300">×</span> Sailor Moon
                </h1>
                <p className="font-display text-[clamp(12px,2.5cqh,19px)] font-bold text-amber-200 tracking-wide">
                  Destruição de Dimensões!
                </p>
              </div>
            )}
          </div>

          {/* Pixie Amore (ou dupla inteira caso não haja corte central) ao lado superior direito */}
          <div
            className={`absolute top-[clamp(2px,3cqh,26px)] animate-pixie-flutter ${
              hasSplitPixies
                ? '-right-[clamp(30px,5.6cqw,72px)] w-[clamp(38px,6.8cqw,82px)] h-[clamp(48px,9.6cqh,104px)]'
                : '-right-[clamp(48px,8.5cqw,112px)] w-[clamp(62px,11cqw,138px)] h-[clamp(48px,9.6cqh,104px)]'
            }`}
            style={{ animationDelay: '0.8s' }}
          >
            <MenuMascot
              kind={hasSplitPixies ? 'amore' : 'pixies'}
              fps={3.0}
              showSparkles
              alt="Pixies Lockette e Amore flutuando"
              className="w-full h-full"
            />
          </div>
        </div>
      </header>

      {/* 5. Painel Central Compacto no Terraço de Pedra Inferior (x ~ 50%, y ~ 62% a 90%) + Mascotes */}
      <div className="absolute inset-x-0 bottom-[clamp(10px,4.5cqh,40px)] z-20 flex items-end justify-center pointer-events-none px-4">
        <div className="relative flex items-end justify-center">
          {/* Row 1: Luna & Artemis empoleirados à esquerda do painel */}
          <div
            className="pointer-events-none shrink-0 -mr-[clamp(6px,0.9cqw,12px)] z-10 w-[clamp(66px,10.5cqw,126px)] h-[clamp(52px,12.5cqh,92px)]"
            style={{ marginBottom: '-2px' }}
          >
            <MenuMascot
              kind="cats"
              fps={2.1}
              alt="Luna e Artemis descansando ao lado do menu"
              className="w-full h-full"
            />
          </div>

          {/* Moldura JRPG dourada / azul-marinho translúcida com os 3 botões principais */}
          <nav
            aria-label="Menu Principal"
            className="pointer-events-auto relative w-[clamp(216px,26cqw,295px)] rounded-xl bg-gradient-to-b from-[#0E163B]/90 via-[#0A102E]/92 to-[#070B22]/94 border-2 border-[#E5C97B]/88 shadow-[0_12px_34px_rgba(4,6,18,0.8),inset_0_0_0_1px_rgba(255,255,255,0.16)] p-[clamp(7px,1.3cqh,11px)] backdrop-blur-md"
          >
            {/* Detalhes dourados discretos nos cantos superiores */}
            <span className="absolute -top-1 left-1/2 -translate-x-1/2 w-12 h-[2px] bg-gradient-to-r from-transparent via-amber-200 to-transparent" />
            <div className="flex flex-col gap-[clamp(5px,1cqh,8px)]">
              <button
                type="button"
                data-start="true"
                onClick={onStartPrologue}
                className="min-h-[clamp(34px,6.8cqh,44px)] px-3.5 rounded-lg bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 hover:brightness-105 active:scale-[0.99] text-[#0A0E24] font-display font-extrabold text-[clamp(14px,2.3cqh,16px)] tracking-wide shadow-[0_4px_16px_rgba(250,204,21,0.38)] border border-amber-100/80 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current shrink-0" />
                <span>Novo Jogo</span>
              </button>

              <button
                type="button"
                disabled={!hasSave}
                onClick={onContinue}
                className={`min-h-[clamp(32px,6.2cqh,40px)] px-3 py-1.5 rounded-lg border text-[clamp(13.5px,2.15cqh,15px)] font-display font-bold tracking-wide transition-all flex flex-col items-center justify-center ${
                  hasSave
                    ? 'bg-[#142054]/92 hover:bg-[#1E2F75] border-[#E5C97B]/60 text-amber-50 cursor-pointer'
                    : 'bg-[#0C122D]/68 border-slate-600/45 text-slate-400/80 cursor-not-allowed'
                }`}
              >
                <span className="flex items-center justify-center gap-2 leading-none">
                  <RotateCcw className="w-4 h-4 shrink-0" />
                  <span>Continuar</span>
                </span>
                {saveSummary && (
                  <span className="mt-1 max-w-full flex items-center justify-center gap-1.5 font-sans text-[10.5px] font-medium tracking-normal text-amber-200/85 leading-none truncate">
                    <span className="truncate">{saveSummary.chapterLabel}</span>
                    {saveSummary.level !== null && (
                      <>
                        <span className="opacity-50 shrink-0">·</span>
                        <span className="font-mono-nums shrink-0">Nv. {saveSummary.level}</span>
                      </>
                    )}
                    {saveSummary.coins !== null && (
                      <>
                        <span className="opacity-50 shrink-0">·</span>
                        <span className="inline-flex items-center gap-0.5 font-mono-nums shrink-0">
                          <EconomyIcon id="coin" className="w-2.5 h-2.5" alt="" />
                          <span>{saveSummary.coins}</span>
                        </span>
                      </>
                    )}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setShowSceneSelect(true)}
                className="min-h-[clamp(32px,6.2cqh,40px)] px-3.5 rounded-lg bg-[#142054]/92 hover:bg-[#1E2F75] border border-[#E5C97B]/55 text-amber-100 font-display font-bold text-[clamp(13.5px,2.15cqh,15px)] tracking-wide transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Compass className="w-4 h-4 text-amber-300 shrink-0" />
                <span>Seleção de Cenas</span>
              </button>
            </div>
          </nav>

          {/* Row 2: Kiko saltitando alegremente à direita do painel */}
          <div
            className="pointer-events-none shrink-0 -ml-[clamp(2px,0.5cqw,6px)] z-10 w-[clamp(52px,8.2cqw,94px)] h-[clamp(52px,12.5cqh,92px)] animate-kiko-hop"
            style={{ marginBottom: '-2px' }}
          >
            <MenuMascot
              kind="kiko"
              fps={2.8}
              alt="Kiko saltitando alegremente ao lado do menu"
              className="w-full h-full"
            />
          </div>
        </div>
      </div>

      {/* Modal compacto de Seleção de Cenas */}
      {showSceneSelect && (
        <div
          className="absolute inset-0 z-40 bg-[#050716]/76 backdrop-blur-sm flex items-center justify-center p-3"
          role="dialog"
          aria-modal="true"
          aria-label="Seleção de Cenas"
        >
          <div className="relative w-full max-w-md max-h-[86cqh] overflow-y-auto rounded-2xl bg-gradient-to-b from-[#111A44] to-[#080C26] border-2 border-[#E5C97B]/85 p-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E5C97B]/35 pb-2 mb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-300" />
                <h2 className="font-display text-base sm:text-lg font-bold text-amber-100">
                  Seleção de Cenas
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowSceneSelect(false)}
                aria-label="Fechar seleção de cenas"
                className="w-7 h-7 rounded-lg bg-[#1A2557] hover:bg-[#243478] border border-amber-300/35 text-amber-100 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {sceneShortcuts.map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => {
                    setShowSceneSelect(false);
                    sc.onSelect();
                  }}
                  className="text-left p-2.5 rounded-xl bg-[#142052]/90 hover:bg-[#1E2E72] border border-[#E5C97B]/40 hover:border-amber-300/80 transition-all flex items-start gap-2 cursor-pointer"
                >
                  {sc.kind === 'battle' ? (
                    <Swords className="w-4 h-4 text-rose-300 shrink-0 mt-0.5" />
                  ) : (
                    <Sparkles className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0 leading-snug">
                    <div className="font-display text-[13.5px] sm:text-sm font-bold text-amber-50 truncate">
                      {sc.label}
                    </div>
                    <div className="text-[12.5px] sm:text-[13px] text-slate-200 mt-0.5 leading-snug">
                      {sc.subtitle}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
