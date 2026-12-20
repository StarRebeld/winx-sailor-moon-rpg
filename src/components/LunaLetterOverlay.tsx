import React, { useEffect, useState } from 'react';
import { STELLA_LETTER_BG_URL } from '../config/assetRegistry';
import { synthAudio } from '../audio/synthAudio';

interface LunaLetterOverlayProps {
  onDismiss: () => void;
}

const SPARKLES = [
  { left: '14%', top: '24%', size: 24, delay: '0.4s', dur: '1.9s', color: '#FDE68A' },
  { left: '24%', top: '16%', size: 17, delay: '0.8s', dur: '2.2s', color: '#E9D5FF' },
  { left: '74%', top: '18%', size: 26, delay: '0.6s', dur: '2.1s', color: '#FEF08A' },
  { left: '85%', top: '32%', size: 20, delay: '1.0s', dur: '1.8s', color: '#FBCFE8' },
  { left: '18%', top: '69%', size: 19, delay: '1.2s', dur: '2.4s', color: '#DDD6FE' },
  { left: '80%', top: '67%', size: 23, delay: '0.7s', dur: '2.0s', color: '#FDE047' },
  { left: '46%', top: '11%', size: 18, delay: '0.9s', dur: '2.3s', color: '#FFFFFF' },
  { left: '61%', top: '80%', size: 17, delay: '1.4s', dur: '2.1s', color: '#FDE68A' },
  { left: '34%', top: '76%', size: 16, delay: '1.1s', dur: '2.0s', color: '#FEF9C3' },
  { left: '68%', top: '42%', size: 15, delay: '0.5s', dur: '2.3s', color: '#FFFFFF' },
] as const;

export const LunaLetterOverlay: React.FC<LunaLetterOverlayProps> = ({ onDismiss }) => {
  const [canDismiss, setCanDismiss] = useState(false);

  useEffect(() => {
    // Som cristalino suave ao abrir o envelope e ao revelar o papel
    const chimeOpen = window.setTimeout(() => {
      synthAudio.playSfx('mercury_skill');
    }, 420);
    const chimeReveal = window.setTimeout(() => {
      synthAudio.playSfx('heal');
    }, 1050);
    // Pequeno atraso para evitar que um duplo clique na última fala pule a carta antes da animação
    const unlockTimer = window.setTimeout(() => {
      setCanDismiss(true);
    }, 900);

    return () => {
      window.clearTimeout(chimeOpen);
      window.clearTimeout(chimeReveal);
      window.clearTimeout(unlockTimer);
    };
  }, []);

  useEffect(() => {
    if (!canDismiss) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
        e.preventDefault();
        synthAudio.playSfx('select');
        onDismiss();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [canDismiss, onDismiss]);

  const handleTap = () => {
    if (!canDismiss) return;
    synthAudio.playSfx('select');
    onDismiss();
  };

  return (
    <div
      className="absolute inset-0 z-50 flex items-center justify-center overflow-hidden select-none cursor-pointer bg-[#140d26]"
      onClick={handleTap}
      role="button"
      tabIndex={0}
      aria-label="Carta"
    >
      {/* Ilustração 16:9 enviada da Stella na carteira abrindo a carta */}
      <img
        src={STELLA_LETTER_BG_URL}
        alt=""
        draggable={false}
        className="animate-letter-bg absolute inset-0 h-full w-full object-cover"
      />

      {/* Brilho suave nas bordas para destacar a carta sem escurecer a cena */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,248,235,0.12)_0%,rgba(28,16,52,0.34)_62%,rgba(16,10,34,0.62)_100%)]" />

      {/* Brilhos estelares ao redor da carta */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {SPARKLES.map((s, idx) => (
          <svg
            key={idx}
            viewBox="0 0 24 24"
            className="animate-letter-sparkle absolute drop-shadow-[0_0_8px_rgba(254,240,138,0.95)]"
            style={{
              left: s.left,
              top: s.top,
              width: s.size,
              height: s.size,
              animationDelay: s.delay,
              animationDuration: s.dur,
            }}
            fill={s.color}
          >
            <path d="M12 0L14.7 9.3L24 12L14.7 14.7L12 24L9.3 14.7L0 12L9.3 9.3L12 0Z" />
          </svg>
        ))}
      </div>

      {/* Envelope delicado + papel creme se desdobrando no centro da tela */}
      <div
        className="animate-letter-envelope relative flex h-[412px] w-[464px] max-w-[92vw] items-end justify-center pb-4 sm:h-[456px] sm:w-[540px]"
        style={{ perspective: '1100px' }}
      >
        {/* Halo luminoso suave atrás do envelope/papel */}
        <div className="pointer-events-none absolute inset-x-[-14%] top-[8%] bottom-[4%] rounded-full bg-[radial-gradient(circle,rgba(254,240,138,0.34)_0%,rgba(216,180,254,0.22)_46%,rgba(0,0,0,0)_74%)] blur-xl" />

        {/* Fundo interno do envelope */}
        <div className="relative h-[206px] w-full rounded-b-2xl rounded-t-md border-2 border-[#d8b8e6] bg-gradient-to-b from-[#f3e5f9] to-[#e9d2f2] shadow-[0_26px_68px_rgba(24,10,48,0.56)] sm:h-[228px]">
          {/* Aba superior do envelope (abre em 3D) */}
          <div
            className="animate-letter-flap absolute inset-x-0 top-0 z-10 h-[116px] sm:h-[126px]"
            style={{ pointerEvents: 'none' }}
          >
            <svg viewBox="0 0 460 136" className="h-full w-full drop-shadow-[0_6px_12px_rgba(91,33,182,0.18)]" preserveAspectRatio="none">
              <path
                d="M2,2 L458,2 L230,130 Z"
                fill="#f8edfc"
                stroke="#cfa6e0"
                strokeWidth="3"
                strokeLinejoin="round"
              />
            </svg>
            {/* Lacinho lilás fofo no selo da aba */}
            <svg
              viewBox="0 0 64 40"
              className="absolute left-1/2 top-[72%] h-9 w-14 -translate-x-1/2 -translate-y-1/2 drop-shadow-[0_2px_4px_rgba(88,28,135,0.3)]"
            >
              <path d="M32 20 C20 6, 4 10, 8 24 C11 33, 24 27, 32 20 Z" fill="#c084fc" stroke="#7e22ce" strokeWidth="2" />
              <path d="M32 20 C44 6, 60 10, 56 24 C53 33, 40 27, 32 20 Z" fill="#c084fc" stroke="#7e22ce" strokeWidth="2" />
              <path d="M29 22 L20 38 L26 36 L31 24 Z" fill="#a855f7" stroke="#7e22ce" strokeWidth="1.5" />
              <path d="M35 22 L44 38 L38 36 L33 24 Z" fill="#a855f7" stroke="#7e22ce" strokeWidth="1.5" />
              <circle cx="32" cy="20" r="6" fill="#d8b4fe" stroke="#7e22ce" strokeWidth="2" />
            </svg>
          </div>

          {/* Papel creme bonitinho saindo e desdobrando suavemente */}
          <div className="animate-letter-paper absolute bottom-[20px] left-1/2 z-20 flex h-[252px] w-[95%] -translate-x-1/2 flex-col justify-between rounded-xl border-2 border-[#e7cfa2] bg-gradient-to-br from-[#fffdf4] via-[#fff7e4] to-[#fcedc8] px-7 py-6 opacity-0 shadow-[0_22px_54px_rgba(68,36,12,0.36)] sm:h-[286px] sm:px-10 sm:py-7">
            {/* Moldura ornamental delicada */}
            <div className="pointer-events-none absolute inset-2.5 rounded-lg border border-dashed border-[#e5be79]/90" />
            {/* Lacinho lilás no topo direito do papel (combinando com a ilustração) */}
            <svg
              viewBox="0 0 64 40"
              className="pointer-events-none absolute -top-4 right-5 h-10 w-16 rotate-[8deg] drop-shadow-[0_3px_6px_rgba(126,34,206,0.3)]"
            >
              <path d="M32 20 C19 6, 3 10, 7 24 C10 33, 24 27, 32 20 Z" fill="#c084fc" stroke="#7e22ce" strokeWidth="2" />
              <path d="M32 20 C45 6, 61 10, 57 24 C54 33, 40 27, 32 20 Z" fill="#c084fc" stroke="#7e22ce" strokeWidth="2" />
              <path d="M29 22 L21 38 L27 36 L31 24 Z" fill="#a855f7" stroke="#7e22ce" strokeWidth="1.5" />
              <path d="M35 22 L43 38 L37 36 L33 24 Z" fill="#a855f7" stroke="#7e22ce" strokeWidth="1.5" />
              <circle cx="32" cy="20" r="6" fill="#e9d5ff" stroke="#7e22ce" strokeWidth="2" />
            </svg>

            {/* Mensagem escrita diretamente dentro do papel */}
            <div className="animate-letter-content flex flex-1 items-center justify-center opacity-0">
              <p
                className="text-center text-[34px] font-bold leading-tight tracking-wide text-[#5b2149] drop-shadow-[0_1px_0_rgba(255,255,255,0.85)] sm:text-[42px]"
                style={{
                  fontFamily: "'Georgia', 'Times New Roman', serif",
                  fontStyle: 'italic',
                }}
              >
                De nada Fadinha!!
              </p>
            </div>

            {/* Assinatura no canto inferior direito com carimbo da Luna piscando e patinha */}
            <div className="animate-letter-stamp flex items-center justify-end gap-3 pr-1 opacity-0">
              <span
                className="text-[19px] font-semibold text-[#6d345a] sm:text-[22px]"
                style={{
                  fontFamily: "'Georgia', 'Times New Roman', serif",
                  fontStyle: 'italic',
                }}
              >
                Assinado:
              </span>

              {/* Carimbo fofo da gata preta Luna (lua dourada na testa + olho piscando) */}
              <div className="relative flex h-[62px] w-[62px] items-center justify-center rounded-full border-2 border-[#7e22ce]/80 bg-[#fdf4ff]/92 shadow-[inset_0_0_0_2px_rgba(250,204,21,0.5),0_4px_12px_rgba(88,28,135,0.26)] sm:h-[66px] sm:w-[66px]">
                <svg viewBox="0 0 64 64" className="h-[52px] w-[52px] sm:h-14 sm:w-14">
                  {/* Orelhas da Luna */}
                  <path d="M16 28 L12 8 L28 19 Z" fill="#1e1b2e" stroke="#110d1e" strokeWidth="1.5" strokeLinejoin="round" />
                  <path d="M48 28 L52 8 L36 19 Z" fill="#1e1b2e" stroke="#110d1e" strokeWidth="1.5" strokeLinejoin="round" />
                  <path d="M18 24 L16 14 L25 20 Z" fill="#d8b4fe" opacity="0.55" />
                  <path d="M46 24 L48 14 L39 20 Z" fill="#d8b4fe" opacity="0.55" />
                  {/* Rosto */}
                  <ellipse cx="32" cy="36" rx="20" ry="18" fill="#1e1b2e" stroke="#110d1e" strokeWidth="1.5" />
                  {/* Lua crescente dourada na testa */}
                  <path
                    d="M32 22 C28.2 22 26 24.8 26 27.2 C26 29.9 28.4 31.8 32 31.8 C35.6 31.8 38 29.9 38 27.2 C38 24.8 35.8 22 32 22 Z"
                    fill="#facc15"
                  />
                  <ellipse cx="32" cy="24.2" rx="4.4" ry="3.4" fill="#1e1b2e" />
                  {/* Olhos fofos com animação de piscar */}
                  <g className="animate-luna-eye-blink">
                    <ellipse cx="23.5" cy="37" rx="4" ry="4.6" fill="#fef08a" />
                    <ellipse cx="24" cy="37.2" rx="2.1" ry="3.2" fill="#3b0764" />
                    <circle cx="22.8" cy="35.6" r="1.2" fill="#ffffff" />

                    <ellipse cx="40.5" cy="37" rx="4" ry="4.6" fill="#fef08a" />
                    <ellipse cx="40" cy="37.2" rx="2.1" ry="3.2" fill="#3b0764" />
                    <circle cx="38.8" cy="35.6" r="1.2" fill="#ffffff" />
                  </g>
                  {/* Bochechas rosadinhas */}
                  <ellipse cx="17.5" cy="41.8" rx="3" ry="1.8" fill="#f472b6" opacity="0.5" />
                  <ellipse cx="46.5" cy="41.8" rx="3" ry="1.8" fill="#f472b6" opacity="0.5" />
                  {/* Nariz e sorriso */}
                  <path d="M30 41.5 Q32 40 34 41.5 Q32 43.4 30 41.5 Z" fill="#f9a8d4" />
                  <path d="M27.5 44 Q30 46.8 32 44.2 Q34 46.8 36.5 44" fill="none" stroke="#f9a8d4" strokeWidth="1.6" strokeLinecap="round" />
                </svg>
              </div>

              {/* Carimbo de patinha fofa ao lado */}
              <svg
                viewBox="0 0 48 48"
                className="h-10 w-10 rotate-[14deg] drop-shadow-[0_2px_5px_rgba(126,34,206,0.26)]"
                fill="#a855f7"
                opacity="0.9"
              >
                <ellipse cx="24" cy="31" rx="10" ry="8.5" />
                <ellipse cx="12.5" cy="20.5" rx="4.5" ry="5.5" transform="rotate(-18 12.5 20.5)" />
                <ellipse cx="20.5" cy="13.5" rx="4.2" ry="5.6" transform="rotate(-6 20.5 13.5)" />
                <ellipse cx="29" cy="13.5" rx="4.2" ry="5.6" transform="rotate(6 29 13.5)" />
                <ellipse cx="36" cy="20.5" rx="4.5" ry="5.5" transform="rotate(18 36 20.5)" />
              </svg>
            </div>
          </div>

          {/* Aba frontal esquerda, direita e inferior cobrindo a base do papel */}
          <svg
            viewBox="0 0 460 238"
            className="pointer-events-none absolute inset-0 z-30 h-full w-full rounded-b-2xl"
            preserveAspectRatio="none"
          >
            <path d="M0,0 L230,132 L0,238 Z" fill="#eedbf6" stroke="#d5b3e3" strokeWidth="2" />
            <path d="M460,0 L230,132 L460,238 Z" fill="#ead4f4" stroke="#d5b3e3" strokeWidth="2" />
            <path d="M0,238 L230,118 L460,238 Z" fill="#f7ebfc" stroke="#d2ace1" strokeWidth="2.4" />
          </svg>
        </div>
      </div>
    </div>
  );
};
