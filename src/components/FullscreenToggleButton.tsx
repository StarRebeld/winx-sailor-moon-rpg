import React, { useEffect, useState } from 'react';
import { Maximize2, Minimize2 } from 'lucide-react';
import { synthAudio } from '../audio/synthAudio';

interface FullscreenToggleButtonProps {
  className?: string;
  iconClassName?: string;
}

type FullscreenDocument = Document & {
  webkitFullscreenEnabled?: boolean;
  mozFullScreenEnabled?: boolean;
  msFullscreenEnabled?: boolean;
  webkitFullscreenElement?: Element | null;
  mozFullScreenElement?: Element | null;
  msFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
  mozCancelFullScreen?: () => Promise<void> | void;
  msExitFullscreen?: () => Promise<void> | void;
};

type FullscreenElement = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
  mozRequestFullScreen?: () => Promise<void> | void;
  msRequestFullscreen?: () => Promise<void> | void;
};

type LockableOrientation = ScreenOrientation & {
  lock?: (orientation: 'landscape') => Promise<void>;
  unlock?: () => void;
};

const FULLSCREEN_SYNC_EVENT = 'game-fullscreen-change';

function getNativeFullscreenElement(): Element | null {
  if (typeof document === 'undefined') return null;
  const doc = document as FullscreenDocument;
  return (
    doc.fullscreenElement ??
    doc.webkitFullscreenElement ??
    doc.mozFullScreenElement ??
    doc.msFullscreenElement ??
    null
  );
}

function isNativeFullscreenAllowed(): boolean {
  if (typeof document === 'undefined') return false;
  const doc = document as FullscreenDocument;
  if (
    doc.fullscreenEnabled === false ||
    doc.webkitFullscreenEnabled === false ||
    doc.mozFullScreenEnabled === false ||
    doc.msFullscreenEnabled === false
  ) {
    return false;
  }
  const el = document.documentElement as FullscreenElement;
  return (
    typeof el.requestFullscreen === 'function' ||
    typeof el.webkitRequestFullscreen === 'function' ||
    typeof el.mozRequestFullScreen === 'function' ||
    typeof el.msRequestFullscreen === 'function'
  );
}

function getFallbackFullscreen(): boolean {
  if (typeof document === 'undefined') return false;
  return document.documentElement.dataset.gameFullscreen === 'true';
}

function setFallbackFullscreen(active: boolean): void {
  if (typeof document === 'undefined') return;
  if (active) {
    document.documentElement.dataset.gameFullscreen = 'true';
  } else {
    delete document.documentElement.dataset.gameFullscreen;
  }
}

function isFullscreenActive(): boolean {
  return Boolean(getNativeFullscreenElement()) || getFallbackFullscreen();
}

function emitFullscreenSync(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event(FULLSCREEN_SYNC_EVENT));
}

function tryLockLandscape(): void {
  try {
    const orient = window.screen?.orientation as LockableOrientation | undefined;
    if (typeof orient?.lock === 'function') {
      void orient.lock('landscape').catch(() => {
        // Orientation lock is optional and unsupported on desktop browsers
      });
    }
  } catch {
    // Ignore unsupported orientation lock
  }
}

function tryUnlockOrientation(): void {
  try {
    const orient = window.screen?.orientation as LockableOrientation | undefined;
    if (typeof orient?.unlock === 'function') {
      orient.unlock();
    }
  } catch {
    // Ignore unsupported orientation unlock
  }
}

async function requestNativeFullscreen(): Promise<boolean> {
  const el = document.documentElement as FullscreenElement;
  if (typeof el.requestFullscreen === 'function') {
    await el.requestFullscreen({ navigationUI: 'hide' });
    return Boolean(getNativeFullscreenElement());
  }
  if (typeof el.webkitRequestFullscreen === 'function') {
    await el.webkitRequestFullscreen();
    return Boolean(getNativeFullscreenElement());
  }
  if (typeof el.mozRequestFullScreen === 'function') {
    await el.mozRequestFullScreen();
    return Boolean(getNativeFullscreenElement());
  }
  if (typeof el.msRequestFullscreen === 'function') {
    await el.msRequestFullscreen();
    return Boolean(getNativeFullscreenElement());
  }
  return false;
}

async function exitNativeFullscreen(): Promise<void> {
  const doc = document as FullscreenDocument;
  if (!getNativeFullscreenElement()) return;
  if (typeof doc.exitFullscreen === 'function') {
    await doc.exitFullscreen();
  } else if (typeof doc.webkitExitFullscreen === 'function') {
    await doc.webkitExitFullscreen();
  } else if (typeof doc.mozCancelFullScreen === 'function') {
    await doc.mozCancelFullScreen();
  } else if (typeof doc.msExitFullscreen === 'function') {
    await doc.msExitFullscreen();
  }
}

export const FullscreenToggleButton: React.FC<FullscreenToggleButtonProps> = ({
  className = 'w-[clamp(26px,5.2cqh,38px)] h-[clamp(26px,5.2cqh,38px)] rounded-lg bg-[#0B0F26]/88 hover:bg-[#171E47] border border-purple-300/40 text-slate-100 flex items-center justify-center shrink-0 cursor-pointer transition-colors',
  iconClassName = 'w-[clamp(12.5px,2.2cqh,17px)] h-[clamp(12.5px,2.2cqh,17px)] text-amber-300 shrink-0',
}) => {
  const [isFullscreen, setIsFullscreen] = useState<boolean>(() => isFullscreenActive());

  useEffect(() => {
    const sync = () => {
      const nativeActive = Boolean(getNativeFullscreenElement());
      if (nativeActive && getFallbackFullscreen()) {
        setFallbackFullscreen(false);
      }
      setIsFullscreen(nativeActive || getFallbackFullscreen());
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && getFallbackFullscreen() && !getNativeFullscreenElement()) {
        setFallbackFullscreen(false);
        tryUnlockOrientation();
        emitFullscreenSync();
      }
    };

    document.addEventListener('fullscreenchange', sync);
    document.addEventListener('webkitfullscreenchange', sync);
    document.addEventListener('mozfullscreenchange', sync);
    document.addEventListener('MSFullscreenChange', sync);
    window.addEventListener(FULLSCREEN_SYNC_EVENT, sync);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('fullscreenchange', sync);
      document.removeEventListener('webkitfullscreenchange', sync);
      document.removeEventListener('mozfullscreenchange', sync);
      document.removeEventListener('MSFullscreenChange', sync);
      window.removeEventListener(FULLSCREEN_SYNC_EVENT, sync);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const handleToggle = async () => {
    synthAudio.unlock();
    synthAudio.playSfx('select');

    if (isFullscreenActive()) {
      try {
        await exitNativeFullscreen();
      } catch {
        // Always ensure expanded fallback is cleared even if native exit throws
      }
      setFallbackFullscreen(false);
      tryUnlockOrientation();
      emitFullscreenSync();
      return;
    }

    let enteredNative = false;
    if (isNativeFullscreenAllowed()) {
      try {
        enteredNative = await requestNativeFullscreen();
      } catch {
        enteredNative = false;
      }
    }

    if (enteredNative) {
      setFallbackFullscreen(false);
      tryLockLandscape();
    } else {
      setFallbackFullscreen(true);
    }
    emitFullscreenSync();
  };

  return (
    <button
      type="button"
      onClick={() => {
        void handleToggle();
      }}
      aria-pressed={isFullscreen}
      aria-label={isFullscreen ? 'Sair da tela cheia' : 'Ativar tela cheia'}
      title={isFullscreen ? 'Sair da tela cheia' : 'Tela cheia'}
      className={className}
    >
      {isFullscreen ? (
        <Minimize2 className={iconClassName} />
      ) : (
        <Maximize2 className={iconClassName} />
      )}
    </button>
  );
};
