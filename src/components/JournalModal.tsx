import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Circle,
  Compass,
  Lock,
  Shield,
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
  getUnlockedCharacterIds,
  JOURNAL_CHARACTERS,
  JOURNAL_STATUS_GUIDE,
  JOURNAL_TACTICAL_RULES,
  type JournalCampaignProgressInput,
  type JournalTabId,
} from '../game/journalData';
import { PortraitAvatar } from './PortraitAvatar';

interface JournalModalProps {
  open: boolean;
  progress: JournalCampaignProgressInput;
  initialTab?: JournalTabId;
  onClose: () => void;
}

export const JournalModal: React.FC<JournalModalProps> = ({
  open,
  progress,
  initialTab = 'missions',
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<JournalTabId>(initialTab);
  const [selectedCharId, setSelectedCharId] = useState<string>('sailor_moon');
  const [, setVersion] = useState(0);

  useEffect(() => {
    return subscribeProcessedAssets(() => setVersion((v) => v + 1));
  }, []);

  useEffect(() => {
    if (open) {
      setActiveTab(initialTab);
    }
  }, [open, initialTab]);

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

  const tabs: Array<{ id: JournalTabId; label: string; icon: React.ReactNode }> = [
    { id: 'missions', label: 'Missões Ativas', icon: <Compass className="w-4 h-4 shrink-0" /> },
    {
      id: 'characters',
      label: `Personagens (${unlockedCount}/${JOURNAL_CHARACTERS.length})`,
      icon: <Users className="w-4 h-4 shrink-0" />,
    },
    { id: 'guide', label: 'Guia Tático & Status', icon: <Shield className="w-4 h-4 shrink-0" /> },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/78 backdrop-blur-sm p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Diário de Missões"
      onClick={(ev) => {
        if (ev.target === ev.currentTarget) onClose();
      }}
    >
      {/* Container mantendo proporção confortável 16:9 mobile & desktop */}
      <div className="relative w-full max-w-[min(96vw,1080px)] h-[min(92vh,640px)] flex items-center justify-center">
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
            paddingTop: 'clamp(34px, 11.5%, 72px)',
            paddingBottom: 'clamp(34px, 11.5%, 72px)',
            paddingLeft: 'clamp(36px, 10%, 108px)',
            paddingRight: 'clamp(36px, 10%, 108px)',
          }}
        >
          {/* Cabeçalho */}
          <div className="flex items-center justify-between gap-3 pb-2.5 border-b border-[#E5C97B]/35 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <BookOpen className="w-5 h-5 text-[#E5C97B] shrink-0" />
              <div className="min-w-0">
                <h2 className="font-display text-[clamp(16px,2.4vw,22px)] font-bold tracking-wide text-amber-100 leading-tight truncate">
                  Diário de Missões
                </h2>
                <p className="text-[12.5px] sm:text-[13.5px] text-slate-300 leading-tight truncate">
                  {primary.chapterLabel}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar Diário"
              className="w-9 h-9 rounded-full bg-[#151D44]/90 hover:bg-[#232F6A] border border-[#E5C97B]/65 text-amber-100 flex items-center justify-center cursor-pointer shrink-0 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* 3 Abas */}
          <div
            role="tablist"
            aria-label="Seções do Diário"
            className="flex items-center gap-1.5 pt-2.5 pb-2 shrink-0 overflow-x-auto"
          >
            {tabs.map((tab) => {
              const isActive = tab.id === activeTab;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-[13.5px] sm:text-[15px] font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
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
          <div className="flex-1 min-h-0 overflow-y-auto pr-1 space-y-4">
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

            {/* ABA 3: GUIA TÁTICO & STATUS */}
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
          </div>
        </div>
      </div>
    </div>
  );
};
