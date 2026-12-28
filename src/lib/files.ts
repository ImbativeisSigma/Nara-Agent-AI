import type { Attachment } from '../types';
import { uid } from './utils';

export const MAX_FILES = 5;
export const MAX_SIZE = 10 * 1024 * 1024;

/**
 * MIME ditentukan dari ekstensi, bukan dari `file.type`, supaya blob tidak bisa
 * dibuka browser sebagai HTML/SVG yang menjalankan script.
 */
const MIME: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  pdf: 'application/pdf',
  txt: 'text/plain;charset=utf-8',
  md: 'text/markdown;charset=utf-8',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
};

export const ACCEPT = Object.keys(MIME)
  .map((ext) => `.${ext}`)
  .join(',');

export type DraftFile = Attachment & { blob: Blob };

export function prepareFiles(incoming: File[], currentCount: number): { accepted: DraftFile[]; errors: string[] } {
  const accepted: DraftFile[] = [];
  const errors: string[] = [];
  for (const file of incoming) {
    const type = MIME[file.name.split('.').pop()?.toLowerCase() ?? ''];
    if (!type) errors.push(`${file.name}: file type not supported`);
    else if (file.size > MAX_SIZE) errors.push(`${file.name}: larger than 10 MB`);
    else if (currentCount + accepted.length >= MAX_FILES) {
      errors.push(`Maximum ${MAX_FILES} files per message`);
      break;
    } else {
      const blob = new Blob([file], { type });
      accepted.push({ id: uid(), name: file.name, type, size: file.size, url: URL.createObjectURL(blob), blob });
    }
  }
  return { accepted, errors };
}
