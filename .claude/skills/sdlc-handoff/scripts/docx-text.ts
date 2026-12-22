/**
 * Prints the text of a .docx file (paragraphs, table cells separated by " | ").
 * Agents use it to read docs/HavaTakip-PRD.docx and docs/HavaTakip-UX-Flow-Spec.docx
 * without extra packages:
 *
 *   node --no-warnings .claude/skills/sdlc-handoff/scripts/docx-text.ts docs/HavaTakip-PRD.docx
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { inflateRawSync } from 'node:zlib';

/** Reads one entry from a zip archive (stored or deflated). */
export function readZipEntry(zip: Buffer, name: string): Buffer | null {
  let end = -1;
  for (let i = zip.length - 22; i >= Math.max(0, zip.length - 65557); i--) {
    if (zip.readUInt32LE(i) === 0x06054b50) {
      end = i;
      break;
    }
  }
  if (end < 0) throw new Error('not a zip file');
  const count = zip.readUInt16LE(end + 10);
  let at = zip.readUInt32LE(end + 16);
  for (let n = 0; n < count; n++) {
    if (zip.readUInt32LE(at) !== 0x02014b50) throw new Error('broken zip directory');
    const method = zip.readUInt16LE(at + 10);
    const size = zip.readUInt32LE(at + 20);
    const nameLength = zip.readUInt16LE(at + 28);
    const extraLength = zip.readUInt16LE(at + 30);
    const commentLength = zip.readUInt16LE(at + 32);
    const local = zip.readUInt32LE(at + 42);
    const entry = zip.toString('utf8', at + 46, at + 46 + nameLength);
    if (entry === name) {
      const start = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28);
      const data = zip.subarray(start, start + size);
      if (method === 0) return data;
      if (method === 8) return inflateRawSync(data);
      throw new Error(`unsupported compression ${method}`);
    }
    at += 46 + nameLength + extraLength + commentLength;
  }
  return null;
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

/** WordprocessingML → plain text: one paragraph per line, one table row per line ("a | b"). */
export function documentText(xml: string): string {
  return xml
    .replace(/<w:tab\/>/g, '\t')
    .replace(/<w:br\/>/g, ' ')
    .replace(/<w:tc\b[^>]*>([\s\S]*?)<\/w:tc>/g, (_, cell: string) => `${cell.replace(/<\/w:p>/g, ' ')} | `)
    .replace(/<\/w:tr>/g, '\n')
    .replace(/<\/w:p>/g, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&(#x?[0-9a-f]+|\w+);/gi, (match, code: string) => {
      if (code.startsWith('#x') || code.startsWith('#X')) return String.fromCodePoint(parseInt(code.slice(2), 16));
      if (code.startsWith('#')) return String.fromCodePoint(Number(code.slice(1)));
      return ENTITIES[code] ?? match;
    })
    .split('\n')
    .map((line) => line.replace(/\s*\|\s*$/, '').replace(/[ \t]+\|[ \t]+/g, ' | ').trimEnd())
    .filter((line) => line.trim() !== '')
    .join('\n');
}

export function docxText(file: string): string {
  const xml = readZipEntry(readFileSync(file), 'word/document.xml');
  if (!xml) throw new Error(`${file} has no word/document.xml`);
  return documentText(xml.toString('utf8'));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const files = process.argv.slice(2);
  if (files.length === 0) {
    process.stderr.write('usage: docx-text.ts <file.docx> [...]\n');
    process.exitCode = 1;
  }
  for (const file of files) {
    process.stdout.write(`${files.length > 1 ? `===== ${file}\n` : ''}${docxText(file)}\n`);
  }
}
