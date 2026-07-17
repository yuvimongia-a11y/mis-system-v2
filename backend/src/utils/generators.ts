import { v4 as uuidv4 } from 'uuid';

export function generateClaimNumber(): string {
  const year = new Date().getFullYear();
  const rand = Math.floor(100000 + Math.random() * 900000);
  return `EXP-${year}-${rand}`;
}

export function generateAssetTag(category: string): string {
  const cleaned = category.replace(/[^a-zA-Z]/g, '');
  const prefix = (cleaned.substring(0, 3) || 'GEN').toUpperCase();
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `AST-${prefix}-${rand}`;
}

export function generateUuid(): string {
  return uuidv4();
}
