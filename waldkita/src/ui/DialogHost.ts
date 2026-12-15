import type { ChapterId, SaveState } from '../types';
import type { WorldEngine } from '../world/WorldEngine';

export interface ShellAction {
  label: string;
  style?: 'primary' | 'soft' | 'danger';
  ico?: string;
  onClick: () => void;
}

export interface ShellConfig {
  tag: string;
  title: string;
  html: string;
  crop?: { x: number; y: number; w: number; h: number };
  actions: ShellAction[];
}

export interface DialogHost {
  body: HTMLElement;
  getState: () => SaveState;
  engine: WorldEngine;
  renderShell: (cfg: ShellConfig) => void;
  showFeedback: (msg: string, gentle?: boolean) => void;
  close: () => void;
  onSave: () => void;
  onUpdateHud: () => void;
  onToast: (msg: string) => void;
  clearExamTimer: () => void;
  setExamTimer: (id: number) => void;
  openAlbum: (backFn?: () => void) => void;
  openRecallDeck: (backFn?: () => void) => void;
  openMockExamHub: (backFn?: () => void) => void;
  openTeacherExport: (backFn?: () => void) => void;
  openFestivalStory: (backFn?: () => void, isPreview?: boolean) => void;
  openCertificate: (backFn?: () => void) => void;
  openChapter: (id: ChapterId) => void;
}

export function escHtml(s: string): string {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
}
