import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Circle,
  Compass,
  Crown,
  Flame,
  Lock,
  Shield,
  Skull,
  Sparkles,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import {
  getProcessedDiaryFrame,
  subscribeProcessedAssets,
} from '../canvas/spriteProcessor';
import { UI_FRAME_DIARY_URL } from '../config/assetRegistry';
import {
  computeJournalMissions,
  getUnlockedBestiaryIds,
  getUnlockedCharacterIds,
  JOURNAL_BESTIARY,
  JOURNAL_CHARACTERS,
  JOURNAL_STATUS_GUIDE,
  JOURNAL_TACTICAL_RULES,
  type BestiaryCategory,
  type JournalCampaignProgressInput,
  type JournalTabId,
} from '../game/journalData';
import {
  equipArtifactOnHero,
  loadEquippedArtifacts,
  loadOwnedArtifacts,
  resolveEquippableHeroId,
  type ArtifactId,
  type EquippedArtifactsMap,
  type OwnedArtifactsMap,
} from '../game/artifacts';
import {
  ACHIEVEMENTS_CATALOG,
  countDistinctHeroesWithArtifact,
  countUnlockedAchievements,
  loadUnlockedAchievements,
  unlockAchievement,
  type AchievementDef,
  type UnlockedAchievementsMap,
} from '../game/achievements';
import { OVERWORLD_CHEST_STORAGE_KEY } from '../game/overworldData';
import { synthAudio } from '../audio/synthAudio';
import { ArtifactSlotPicker } from './ArtifactSlotPicker';
import { EconomyIcon } from './EconomyIcon';
import { PortraitAvatar } from './PortraitAvatar';

interface JournalModalProps {
  open: boolean;
  progress: JournalCampaignProgressInput;
  initialTab?: JournalTabId;
  onAchievementUnlocked?: (achievement: AchievementDef) => void;
  onClose: () => void;
}

export const JournalModal: React.FC<JournalModalProps> = ({
  open,
  progress,
  initialTab = 'missions',
  onAchievementUnlocked,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<JournalTabId>(initialTab);
  const [selectedCharId, setSelectedCharId] = useState<string>('sailor_moon');
  const [bestiaryFilter, setBestiaryFilter] = useState<BestiaryCategory>('all');
  const [selectedBestiaryId, setSelectedBestiaryId] = useState<string>('darcy');
  const [ownedArtifacts, setOwnedArtifacts] = useState<OwnedArtifactsMap>(() => loadOwnedArtifacts());
  const [equippedArtifacts, setEquippedArtifacts] = useState<EquippedArtifactsMap>(() =>
    loadEquippedArtifacts()
  );
  const [unlockedAchievements, setUnlockedAchievements] = useState<UnlockedAchievementsMap>(() =>
    loadUnlockedAchievements()
  );
  const [openedChestsCount, setOpenedChestsCount] = useState<number>(0);
  const [, setVersion] = useState(0);

  useEffect(() => {
    return subscribeProcessedAssets(() => setVersion((v) => v + 1));
  }, []);

  useEffect(() => {
    if (open) {
      setActiveTab(initialTab);
      setOwnedArtifacts(loadOwnedArtifacts());
      setEquippedArtifacts(loadEquippedArtifacts());
      setUnlockedAchievements(loadUnlockedAchievements());
      try {
        const raw = localStorage.getItem(OVERWORLD_CHEST_STORAGE_KEY);
        const parsed = raw ? (JSON.parse(raw) as unknown) : [];
        setOpenedChestsCount(Array.isArray(parsed) ? parsed.length : 0);
      } catch {
        setOpenedChestsCount(0);
      }
      synthAudio.playSfx('journal_page');
    }
  }, [open, initialTab]);

  const handleEquipArtifact = (heroId: string, artifactId: ArtifactId | null) => {
    const res = equipArtifactOnHero(heroId, artifactId);
    setEquippedArtifacts(res.equipped);
    if (countDistinctHeroesWithArtifact(res.equipped) >= 4) {
      const achRes = unlockAchievement('colecionador_arcano');
      if (achRes.unlocked) {
        setUnlockedAchievements(achRes.nextMap);
        onAchievementUnlocked?.(achRes.def);
      }
    }
  };

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        ev.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const frameUrl = getProcessedDiaryFrame(UI_FRAME_DIARY_URL);
  const { primary, secondary } = computeJournalMissions(progress);
  const unlockedIds = getUnlockedCharacterIds(progress);
  const unlockedCount = JOURNAL_CHARACTERS.filter((c) => unlockedIds.has(c.id)).length;
  const activeChar =
    JOURNAL_CHARACTERS.find((c) => c.id === selectedCharId) ?? JOURNAL_CHARACTERS[0];
  const isActiveCharUnlocked = unlockedIds.has(activeChar.id);

  const unlockedBestiaryIds = getUnlockedBestiaryIds(progress);
  const unlockedBestiaryCount = JOURNAL_BESTIARY.filter((e) =>
    unlockedBestiaryIds.has(e.id)
  ).length;
  const filteredBestiary = JOURNAL_BESTIARY.filter((entry) =>
    bestiaryFilter === 'all' ? true : entry.tier === bestiaryFilter
  );
  const activeBestiary =
    filteredBestiary.find((e) => e.id === selectedBestiaryId) ??
    filteredBestiary[0] ??
    JOURNAL_BESTIARY[0];
  const isActiveBestiaryUnlocked = unlockedBestiaryIds.has(activeBestiary.id);

  const unlockedAchievementsCount = countUnlockedAchievements(unlockedAchievements);
  const equippedHeroesCount = countDistinctHeroesWithArtifact(equippedArtifacts);

  const tabs: Array<{ id: JournalTabId; label: string; icon: React.ReactNode }> = [
    { id: 'missions', label: 'Missões', icon: <Compass className="w-4 h-4 shrink-0" /> },
    {
      id: 'characters',
      label: `Personagens (${unlockedCount}/${JOURNAL_CHARACTERS.length})`,
      icon: <Users className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'bestiary',
      label: `Bestiário (${unlockedBestiaryCount}/${JOURNAL_BESTIARY.length})`,
      icon: <Skull className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'achievements',
      label: `Conquistas (${unlockedAchievementsCount}/${ACHIEVEMENTS_CATALOG.length})`,
      icon: <Trophy className="w-4 h-4 shrink-0" />,
    },
    { id: 'guide', label: 'Guia Tático', icon: <Shield className="w-4 h-4 shrink-0" /> },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/78 backdrop-blur-sm p-2 sm:p-4 animate-modal-backdrop-in"
      role="dialog"
      aria-modal="true"
      aria-label="Diário de Missões"
      onClick={(ev) => {
        if (ev.target === ev.currentTarget) onClose();
      }}
    >
      {/* Container mantendo proporção confortável 16:9 mobile & desktop */}
      <div className="relative w-full max-w-[min(97vw,1080px)] h-[min(94vh,640px)] flex items-center justify-center animate-modal-panel-in">
        {/* Moldura ornamental HD processada com flood-fill externo */}
        {frameUrl ? (
          <img
            src={frameUrl}
            alt=""
            aria-hidden="true"
            draggable={false}
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none drop-shadow-[0_18px_40px_rgba(0,0,0,0.85)]"
          />
        ) : (
          <div
            aria-hidden="true"
            className="absolute inset-[2%] rounded-2xl bg-[#0B0F26] border-4 border-[#E5C97B] shadow-[0_18px_40px_rgba(0,0,0,0.85)]"
          />
        )}

        {/* Área segura interna proporcional dentro da moldura dourada */}
        <div
          className="relative z-10 w-full h-full flex flex-col box-border overflow-hidden text-slate-100"
          style={{
            paddingTop: 'clamp(22px, 8.5%, 68px)',
            paddingBottom: 'clamp(22px, 8.5%, 68px)',
            paddingLeft: 'clamp(24px, 7.5%, 104px)',
            paddingRight: 'clamp(24px, 7.5%, 104px)',
          }}
        >
          {/* Cabeçalho */}
          <div className="flex items-center justify-between gap-2 pb-1.5 sm:pb-2.5 border-b border-[#E5C97B]/35 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <BookOpen className="w-4 h-4 sm:w-5 sm:h-5 text-[#E5C97B] shrink-0" />
              <div className="min-w-0">
                <h2 className="font-display text-[clamp(14px,2.2vw,22px)] font-bold tracking-wide text-amber-100 leading-tight truncate">
                  Diário de Missões
                </h2>
                <p className="text-[11px] sm:text-[13.5px] text-slate-300 leading-tight truncate">
                  {primary.chapterLabel}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar Diário"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#151D44]/90 hover:bg-[#232F6A] border border-[#E5C97B]/65 text-amber-100 flex items-center justify-center cursor-pointer shrink-0 transition-colors touch-manipulation"
            >
              <X className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </div>

          {/* 5 Abas (scroll horizontal suave em telas compactas) */}
          <div
            role="tablist"
            aria-label="Seções do Diário"
            className="flex items-center gap-1 sm:gap-1.5 pt-1.5 sm:pt-2.5 pb-1.5 sm:pb-2 shrink-0 overflow-x-auto touch-pan-x"
          >
            {tabs.map((tab) => {
              const isActive = tab.id === activeTab;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => {
                    if (tab.id !== activeTab) synthAudio.playSfx('journal_page');
                    setActiveTab(tab.id);
                  }}
                  className={`flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-lg text-[12px] sm:text-[14.5px] font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors touch-manipulation ${
                    isActive
                      ? 'bg-[#E5C97B] text-[#0B0F26] shadow'
                      : 'bg-[#121A40]/85 hover:bg-[#1E2A61] text-amber-100/90 border border-[#E5C97B]/30'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Conteúdo rolável */}
          <div key={activeTab} className="flex-1 min-h-0 overflow-y-auto pr-1 space-y-4 animate-modal-view-in">
            {/* ABA 1: MISSÕES ATIVAS */}
            {activeTab === 'missions' && (
              <div className="space-y-4 pt-1">
                <section aria-label="Objetivo Principal">
                  <div className="flex items-center justify-between gap-2 text-[13px] font-semibold text-[#E5C97B] pb-1.5">
                    <span>Objetivo Principal</span>
                    <span className="text-slate-300 font-normal">{primary.chapterLabel}</span>
                  </div>
                  <div className="rounded-xl bg-[#11193D]/90 border border-[#E5C97B]/55 p-4">
                    <div className="flex items-start gap-3">
                      {primary.done ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                      ) : (
                        <Circle className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
                      )}
                      <div className="space-y-1.5">
                        <h3 className="text-[16px] sm:text-[18px] font-bold text-amber-100 leading-snug">
                          {primary.title}
                        </h3>
                        <p className="text-[14px] sm:text-[15.5px] text-slate-200 leading-relaxed">
                          {primary.hint}
                        </p>
                      </div>
                    </div>
                  </div>
                </section>

                <section aria-label="Tarefas Secundárias">
                  <div className="text-[13px] font-semibold text-sky-300 pb-1.5">
                    Tarefas Secundárias
                  </div>
                  <div className="divide-y divide-[#E5C97B]/18 rounded-xl bg-[#0E1535]/80 border border-slate-500/30">
                    {secondary.map((item) => (
                      <div
                        key={item.id}
                        className="p-3.5 flex items-start gap-3"
                      >
                        {item.done ? (
                          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                        ) : (
                          <Circle className="w-5 h-5 text-sky-300/80 shrink-0 mt-0.5" />
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <span
                              className={`text-[14.5px] sm:text-[16px] font-bold leading-snug ${
                                item.done ? 'text-emerald-300 line-through opacity-85' : 'text-slate-100'
                              }`}
                            >
                              {item.title}
                            </span>
                            <span className="text-[13px] font-mono-nums text-amber-200/90 shrink-0">
                              {item.progressText ? `${item.progressText} · ` : ''}
                              {item.chapterLabel}
                            </span>
                          </div>
                          <p className="text-[14px] text-slate-300 leading-relaxed mt-0.5">
                            {item.hint}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            )}

            {/* ABA 2: PERSONAGENS (FICHÁRIO) */}
            {activeTab === 'characters' && (
              <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] gap-3.5 pt-1">
                {/* Grade de seleção com descobertas e silhuetas bloqueadas */}
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-3 gap-2 content-start">
                  {JOURNAL_CHARACTERS.map((char) => {
                    const isUnlocked = unlockedIds.has(char.id);
                    const isSelected = char.id === activeChar.id;
                    return (
                      <button
                        key={char.id}
                        type="button"
                        onClick={() => setSelectedCharId(char.id)}
                        className={`relative rounded-xl p-1.5 flex flex-col items-center gap-1 cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-[#1F2D6B] ring-2 ring-[#E5C97B]'
                            : 'bg-[#10173A]/85 hover:bg-[#192457] border border-slate-600/35'
                        }`}
                      >
                        <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-lg overflow-hidden bg-[#070B1E] relative flex items-center justify-center">
                          {isUnlocked ? (
                            <PortraitAvatar
                              templateId={char.templateId}
                              name={char.name}
                              mood="neutral"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center bg-[#060919] relative">
                              <div className="w-full h-full opacity-20 brightness-0 invert-[0.18]">
                                <PortraitAvatar
                                  templateId={char.templateId}
                                  name="Bloqueada"
                                  mood="neutral"
                                />
                              </div>
                              <Lock className="w-5 h-5 text-slate-400 absolute" />
                            </div>
                          )}
                        </div>
                        <span
                          className={`text-[12px] font-bold leading-tight text-center truncate w-full ${
                            isUnlocked ? 'text-amber-100' : 'text-slate-400'
                          }`}
                        >
                          {isUnlocked ? char.name.split(' (')[0] : '???'}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Detalhe da ficha */}
                <div className="rounded-xl bg-[#11193D]/90 border border-[#E5C97B]/40 p-4 flex flex-col gap-3">
                  {isActiveCharUnlocked ? (
                    <>
                      <div className="flex items-center gap-3.5">
                        <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden border-2 border-[#E5C97B]/80 bg-[#070B1E] shrink-0">
                          <PortraitAvatar
                            templateId={activeChar.templateId}
                            name={activeChar.name}
                            mood="neutral"
                          />
                        </div>
                        <div className="min-w-0 space-y-0.5">
                          <h3 className="text-[17px] sm:text-[19px] font-bold text-amber-100 leading-tight">
                            {activeChar.name}
                          </h3>
                          <p className="text-[13.5px] text-slate-300 leading-snug">
                            {activeChar.role}
                          </p>
                          <p
                            className={`text-[13px] font-semibold leading-snug ${
                              activeChar.faction === 'enemy'
                                ? 'text-purple-300'
                                : activeChar.faction === 'support'
                                ? 'text-sky-300'
                                : 'text-emerald-300'
                            }`}
                          >
                            {activeChar.element}
                          </p>
                        </div>
                      </div>

                      {activeChar.faction !== 'enemy' && (() => {
                        const eqId =
                          resolveEquippableHeroId(activeChar.templateId) ??
                          resolveEquippableHeroId(activeChar.id);
                        return eqId ? (
                          <ArtifactSlotPicker
                            heroId={eqId}
                            owned={ownedArtifacts}
                            equipped={equippedArtifacts}
                            onChange={handleEquipArtifact}
                          />
                        ) : null;
                      })()}

                      <div className="border-t border-[#E5C97B]/20 pt-2.5 space-y-2">
                        <div>
                          <span className="text-[12.5px] font-semibold text-[#E5C97B]">
                            Pontos Fortes
                          </span>
                          <p className="text-[14px] sm:text-[15px] text-slate-100 leading-relaxed mt-0.5">
                            {activeChar.strengths}
                          </p>
                        </div>
                        <div>
                          <span className="text-[12.5px] font-semibold text-[#E5C97B]">
                            Biografia (1ª Temporada)
                          </span>
                          <p className="text-[14px] sm:text-[15px] text-slate-200 leading-relaxed mt-0.5">
                            {activeChar.bio}
                          </p>
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="flex flex-col items-center justify-center text-center py-6 gap-2.5">
                      <div className="w-16 h-16 rounded-full bg-[#070B1E] border border-slate-600/60 flex items-center justify-center">
                        <Lock className="w-7 h-7 text-slate-400" />
                      </div>
                      <h3 className="text-[16px] sm:text-[18px] font-bold text-slate-200">
                        {activeChar.silhouetteLabel}
                      </h3>
                      <p className="text-[14px] sm:text-[15px] text-slate-400 max-w-xs leading-relaxed">
                        Registro ainda bloqueado. {activeChar.unlockHint}.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ABA 3: BESTIÁRIO */}
            {activeTab === 'bestiary' && (
              <div className="space-y-3 pt-1">
                {/* Filtros de categoria */}
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5">
                    {(
                      [
                        { id: 'all', label: `Todos (${JOURNAL_BESTIARY.length})` },
                        {
                          id: 'monster',
                          label: `Monstros (${JOURNAL_BESTIARY.filter((e) => e.tier === 'monster').length})`,
                        },
                        {
                          id: 'boss',
                          label: `Chefes (${JOURNAL_BESTIARY.filter((e) => e.tier === 'boss').length})`,
                        },
                      ] as const
                    ).map((filter) => {
                      const active = bestiaryFilter === filter.id;
                      return (
                        <button
                          key={filter.id}
                          type="button"
                          onClick={() => setBestiaryFilter(filter.id)}
                          className={`px-2.5 py-1 rounded-lg text-[12.5px] sm:text-[13.5px] font-bold cursor-pointer transition-colors ${
                            active
                              ? 'bg-purple-400/30 text-amber-100 border border-purple-300/80'
                              : 'bg-[#10173A]/85 hover:bg-[#192457] text-slate-300 border border-slate-600/35'
                          }`}
                        >
                          {filter.label}
                        </button>
                      );
                    })}
                  </div>
                  <span className="text-[12.5px] font-mono-nums text-amber-200/85">
                    {unlockedBestiaryCount}/{JOURNAL_BESTIARY.length} catalogados
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-[minmax(0,0.95fr)_minmax(0,1.35fr)] gap-3.5">
                  {/* Lista / Grade de monstros e chefes */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-2 gap-2 content-start">
                    {filteredBestiary.map((entry) => {
                      const isUnlocked = unlockedBestiaryIds.has(entry.id);
                      const isSelected = entry.id === activeBestiary.id;
                      const isBoss = entry.tier === 'boss';
                      return (
                        <button
                          key={entry.id}
                          type="button"
                          onClick={() => setSelectedBestiaryId(entry.id)}
                          className={`relative rounded-xl p-2 flex flex-col items-center gap-1 cursor-pointer transition-colors ${
                            isSelected
                              ? 'bg-[#22194A] ring-2 ring-[#E5C97B]'
                              : 'bg-[#10173A]/85 hover:bg-[#1A204C] border border-slate-600/35'
                          }`}
                        >
                          {isBoss && isUnlocked && (
                            <Crown
                              className="w-3.5 h-3.5 text-amber-300 absolute top-1.5 right-1.5 drop-shadow"
                              aria-label="Chefe"
                            />
                          )}
                          <div
                            className={`w-12 h-12 sm:w-14 sm:h-14 rounded-lg overflow-hidden relative flex items-center justify-center ${
                              isBoss ? 'bg-[#190D2E] border border-amber-300/35' : 'bg-[#070B1E]'
                            }`}
                          >
                            {isUnlocked ? (
                              <PortraitAvatar
                                templateId={entry.templateId}
                                name={entry.name}
                                mood="battle"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center bg-[#060919] relative">
                                <div className="w-full h-full opacity-20 brightness-0 invert-[0.18]">
                                  <PortraitAvatar
                                    templateId={entry.templateId}
                                    name="Bloqueado"
                                    mood="neutral"
                                  />
                                </div>
                                <Lock className="w-5 h-5 text-slate-400 absolute" />
                              </div>
                            )}
                          </div>
                          <span
                            className={`text-[12px] font-bold leading-tight text-center truncate w-full ${
                              isUnlocked
                                ? isBoss
                                  ? 'text-amber-200'
                                  : 'text-purple-200'
                                : 'text-slate-400'
                            }`}
                          >
                            {isUnlocked ? entry.name : '???'}
                          </span>
                          <span className="text-[10.5px] leading-none text-slate-400 truncate w-full text-center">
                            {isUnlocked ? (isBoss ? 'Chefe' : 'Monstro') : 'Bloqueado'}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Ficha detalhada do monstro / chefe */}
                  <div
                    key={activeBestiary.id}
                    className="rounded-xl bg-[#111536]/92 border border-purple-400/45 p-3.5 sm:p-4 flex flex-col gap-3 animate-modal-view-in"
                  >
                    {isActiveBestiaryUnlocked ? (
                      <>
                        {/* Cabeçalho da ficha */}
                        <div className="flex items-start gap-3">
                          <div
                            className={`w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden shrink-0 border-2 ${
                              activeBestiary.tier === 'boss'
                                ? 'border-amber-300/85 bg-[#1B0E32]'
                                : 'border-purple-400/70 bg-[#070B1E]'
                            }`}
                          >
                            <PortraitAvatar
                              templateId={activeBestiary.templateId}
                              name={activeBestiary.name}
                              mood="battle"
                            />
                          </div>
                          <div className="flex-1 min-w-0 space-y-0.5">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="text-[17px] sm:text-[19px] font-bold text-amber-100 leading-tight">
                                {activeBestiary.name}
                              </h3>
                              <span
                                className={`px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-wide ${
                                  activeBestiary.tier === 'boss'
                                    ? 'bg-amber-400/20 border border-amber-300/60 text-amber-200'
                                    : 'bg-purple-500/20 border border-purple-300/50 text-purple-200'
                                }`}
                              >
                                {activeBestiary.tier === 'boss' ? 'Chefe' : 'Monstro Sombrio'}
                              </span>
                            </div>
                            <p className="text-[13px] text-slate-300 leading-snug">
                              {activeBestiary.title} · {activeBestiary.factionLabel}
                            </p>
                            <p className="text-[12.5px] font-semibold text-purple-300 leading-snug">
                              {activeBestiary.element}
                            </p>
                            <div className="flex items-center gap-3 pt-0.5 flex-wrap text-[12px]">
                              <span className="flex items-center gap-0.5 text-amber-300" title={`Ameaça ${activeBestiary.threatLevel}/5`}>
                                {Array.from({ length: 5 }).map((_, idx) => (
                                  <Flame
                                    key={idx}
                                    className={`w-3.5 h-3.5 ${
                                      idx < activeBestiary.threatLevel
                                        ? 'text-rose-400 fill-rose-400/80'
                                        : 'text-slate-600'
                                    }`}
                                  />
                                ))}
                              </span>
                              <span className="font-mono-nums text-emerald-300 font-semibold">
                                +{activeBestiary.rewards.xp} XP · +{activeBestiary.rewards.coins} Moedas
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Atributos numéricos */}
                        <div className="grid grid-cols-4 gap-1.5 font-mono-nums text-center">
                          {(
                            [
                              { label: 'HP', value: activeBestiary.stats.hp, color: 'text-emerald-300' },
                              { label: 'MP', value: activeBestiary.stats.mp, color: 'text-sky-300' },
                              { label: 'ATK', value: activeBestiary.stats.atk, color: 'text-rose-300' },
                              { label: 'MAG', value: activeBestiary.stats.mag, color: 'text-purple-300' },
                              { label: 'DEF', value: activeBestiary.stats.def, color: 'text-amber-200' },
                              { label: 'RES', value: activeBestiary.stats.res, color: 'text-cyan-300' },
                              { label: 'MOV', value: activeBestiary.stats.mov, color: 'text-slate-200' },
                              { label: 'SPD', value: activeBestiary.stats.spd, color: 'text-yellow-300' },
                            ] as const
                          ).map((st) => (
                            <div
                              key={st.label}
                              className="rounded-lg bg-[#090D24]/90 border border-slate-600/35 py-1 px-1.5"
                            >
                              <div className="text-[10.5px] font-bold text-slate-400 leading-tight">
                                {st.label}
                              </div>
                              <div className={`text-[13.5px] font-extrabold leading-tight ${st.color}`}>
                                {st.value}
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Descrição e local */}
                        <div className="space-y-1.5 border-t border-purple-300/20 pt-2">
                          <div className="text-[12.5px] text-slate-300">
                            <span className="font-semibold text-[#E5C97B]">Localização:</span>{' '}
                            {activeBestiary.habitat}
                          </div>
                          <p className="text-[13.5px] sm:text-[14px] text-slate-200 leading-relaxed">
                            {activeBestiary.lore}
                          </p>
                        </div>

                        {/* Habilidades */}
                        <div className="space-y-1.5">
                          <div className="text-[12.5px] font-semibold text-[#E5C97B]">
                            Habilidades Conhecidas
                          </div>
                          <div className="space-y-1.5">
                            {activeBestiary.skills.map((sk) => (
                              <div
                                key={sk.name}
                                className={`rounded-lg px-2.5 py-2 border ${
                                  sk.isSupreme
                                    ? 'bg-[#21153F]/95 border-amber-300/50'
                                    : 'bg-[#0B102B]/90 border-slate-600/35'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2 flex-wrap">
                                  <span className="flex items-center gap-1.5 text-[13px] sm:text-[13.5px] font-bold text-amber-100">
                                    {sk.isSupreme && (
                                      <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                                    )}
                                    {sk.name}
                                  </span>
                                  <span className="text-[11.5px] font-mono-nums text-sky-300 shrink-0">
                                    {sk.mpCost} MP · Alc. {sk.range}
                                  </span>
                                </div>
                                <p className="text-[12.5px] text-slate-300 leading-snug mt-0.5">
                                  {sk.summary}
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Fraquezas e estratégia */}
                        <div className="rounded-lg bg-[#0A1730]/85 border border-emerald-400/30 px-3 py-2 space-y-1">
                          <div className="text-[12.5px] text-emerald-200 leading-snug">
                            <span className="font-bold text-emerald-300">Fraqueza:</span>{' '}
                            {activeBestiary.weakness}
                          </div>
                          <div className="text-[12.5px] text-slate-200 leading-snug">
                            <span className="font-bold text-amber-200">Dica tática:</span>{' '}
                            {activeBestiary.strategy}
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="flex flex-col items-center justify-center text-center py-8 gap-2.5">
                        <div className="w-16 h-16 rounded-full bg-[#070B1E] border border-slate-600/60 flex items-center justify-center">
                          <Lock className="w-7 h-7 text-slate-400" />
                        </div>
                        <h3 className="text-[16px] sm:text-[18px] font-bold text-slate-200">
                          {activeBestiary.silhouetteLabel}
                        </h3>
                        <p className="text-[14px] text-slate-400 max-w-xs leading-relaxed">
                          Registro ainda bloqueado no Bestiário. {activeBestiary.unlockHint}.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* ABA 4: GUIA TÁTICO & STATUS */}
            {activeTab === 'guide' && (
              <div className="space-y-4 pt-1">
                <section aria-label="Regras Táticas Essenciais">
                  <div className="text-[13px] font-semibold text-[#E5C97B] pb-1.5">
                    Regras de Combate
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {JOURNAL_TACTICAL_RULES.map((rule) => (
                      <div
                        key={rule.title}
                        className="rounded-xl bg-[#11193D]/88 border border-[#E5C97B]/35 p-3"
                      >
                        <h3 className="text-[14.5px] sm:text-[15.5px] font-bold text-amber-100 leading-snug">
                          {rule.title}
                        </h3>
                        <p className="text-[14px] text-slate-200 leading-relaxed mt-0.5">
                          {rule.detail}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>

                <section aria-label="Efeitos de Status">
                  <div className="text-[13px] font-semibold text-sky-300 pb-1.5">
                    Status de Batalha
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {JOURNAL_STATUS_GUIDE.map((st) => (
                      <div
                        key={st.id}
                        className="rounded-xl bg-[#0E1535]/85 border border-slate-600/35 p-3 space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="text-[14.5px] sm:text-[15.5px] font-bold"
                            style={{ color: st.accentColor }}
                          >
                            {st.name}
                          </span>
                          <span className="text-[12.5px] text-slate-300 font-mono-nums whitespace-nowrap">
                            {st.kind === 'buff'
                              ? 'Benefício'
                              : st.kind === 'debuff'
                              ? 'Penalidade'
                              : 'Cura'}{' '}
                            · {st.durationLabel}
                          </span>
                        </div>
                        <p className="text-[14px] text-slate-200 leading-relaxed">
                          {st.effect}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            )}

            {/* ABA 5: CONQUISTAS & TROFÉUS */}
            {activeTab === 'achievements' && (
              <div className="space-y-3 pt-1">
                <div className="rounded-xl bg-[#11193D]/90 border border-[#E5C97B]/45 px-3.5 py-2.5 flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <Trophy className="w-5 h-5 text-[#FACC15]" />
                    <div>
                      <div className="text-[13px] sm:text-sm font-black text-amber-100 leading-tight">
                        Conquistas & Troféus
                      </div>
                      <div className="text-[11.5px] text-slate-300">
                        Desbloqueie troféus explorando e vencendo batalhas para ganhar moedas extras.
                      </div>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-[#070B1E] border border-amber-300/60 text-xs font-black text-[#FACC15]">
                    {unlockedAchievementsCount}/{ACHIEVEMENTS_CATALOG.length} Desbloqueadas
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {ACHIEVEMENTS_CATALOG.map((ach) => {
                    const isUnlocked = Boolean(unlockedAchievements[ach.id]);
                    const rawProg =
                      ach.id === 'cacador_tesouros'
                        ? openedChestsCount
                        : ach.id === 'colecionador_arcano'
                        ? equippedHeroesCount
                        : null;
                    const maxProg = ach.progressMax ?? null;
                    const clampedProg =
                      rawProg !== null && maxProg !== null
                        ? Math.min(maxProg, rawProg)
                        : null;

                    return (
                      <div
                        key={ach.id}
                        className={`rounded-xl border p-3 flex items-start gap-3 transition ${
                          isUnlocked
                            ? 'bg-gradient-to-br from-[#2B2008]/90 via-[#171B3D]/92 to-[#1D180A]/90 border-[#FACC15]/80 shadow-[0_0_16px_rgba(250,204,21,0.16)]'
                            : 'bg-[#0E1431]/85 border-slate-600/45 opacity-80'
                        }`}
                      >
                        <div
                          className={`w-11 h-11 rounded-xl border-2 flex items-center justify-center shrink-0 text-xl ${
                            isUnlocked
                              ? 'bg-[#FACC15]/20 border-[#FACC15]/85'
                              : 'bg-[#070B1E] border-slate-600/60 grayscale'
                          }`}
                        >
                          {ach.iconGlyph}
                        </div>
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex items-start justify-between gap-2">
                            <h3
                              className={`text-[13.5px] sm:text-[14.5px] font-black leading-snug ${
                                isUnlocked ? 'text-amber-100' : 'text-slate-200'
                              }`}
                            >
                              {ach.title}
                            </h3>
                            <span
                              className={`px-1.5 py-0.5 rounded-md border flex items-center gap-0.5 text-[11px] font-black shrink-0 ${
                                isUnlocked
                                  ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                                  : 'bg-[#070B1E]/90 border-amber-300/40 text-amber-200'
                              }`}
                            >
                              {isUnlocked ? (
                                <CheckCircle2 className="w-3 h-3" />
                              ) : (
                                <>
                                  +{ach.rewardCoins}
                                  <EconomyIcon id="coin" className="w-3 h-3" alt="Moedas" />
                                </>
                              )}
                            </span>
                          </div>
                          <p className="text-[12.5px] text-slate-300 leading-snug">
                            {ach.description}
                          </p>
                          {maxProg !== null && clampedProg !== null && (
                            <div className="pt-0.5 space-y-1">
                              <div className="flex items-center justify-between text-[11px] font-bold text-slate-300">
                                <span>Progresso</span>
                                <span className={isUnlocked ? 'text-amber-300' : 'text-cyan-200'}>
                                  {clampedProg}/{maxProg}
                                </span>
                              </div>
                              <div className="h-1.5 rounded-full bg-[#070B1E] overflow-hidden border border-slate-700/70">
                                <div
                                  className={`h-full rounded-full transition-all ${
                                    isUnlocked ? 'bg-[#FACC15]' : 'bg-cyan-400'
                                  }`}
                                  style={{ width: `${Math.round((clampedProg / maxProg) * 100)}%` }}
                                />
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
