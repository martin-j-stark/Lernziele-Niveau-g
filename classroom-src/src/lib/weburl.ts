export const LIVE_URL = new URL((window as any).CS_CFG?.live ?? '../live/', location.href).href;
/** Macht aus einer Eingabe eine einbettbare Adresse. */
export function webUrl(s: string): string {
  s = (s ?? '').trim(); if (!s) return ''; if (/^ll ?live$/i.test(s)) return LIVE_URL + '#lehrer'; if (!/^[a-z]+:/i.test(s) && !/^\.\.?\//.test(s)) s = 'https://' + s;
  let m = /^https?:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|live\/)|youtu\.be\/)([\w-]{6,})(?:[?&#](?:.*&)?t=(\d+))?/i.exec(s); if (m) return `https://www.youtube-nocookie.com/embed/${m[1]}${m[2] ? '?start=' + m[2] : ''}`;
  m = /^https?:\/\/(?:www\.)?vimeo\.com\/(\d+)/i.exec(s); if (m) return 'https://player.vimeo.com/video/' + m[1];
  return /^(https?:\/\/|\.\.?\/)/i.test(s) ? s : '';
}
