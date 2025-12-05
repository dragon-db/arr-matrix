import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** Merge Tailwind classes */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Format bytes to human readable string */
export function formatBytes(bytes: number, decimals = 2): string {
  if (bytes === 0) return '0 B';

  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB', 'PB'];

  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

/** Format age in days/hours */
export function formatAge(ageHours: number): string {
  if (ageHours < 1) return 'Just now';
  if (ageHours < 24) return `${Math.floor(ageHours)}h`;
  const days = Math.floor(ageHours / 24);
  if (days < 30) return `${days}d`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo`;
  return `${Math.floor(months / 12)}y`;
}

/** Format date string */
export function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

/** Format time remaining */
export function formatTimeLeft(timeleft: string | undefined): string {
  if (!timeleft) return 'Unknown';
  return timeleft;
}

/** Calculate progress percentage */
export function calculateProgress(size: number, sizeleft: number): number {
  if (size === 0) return 0;
  return Math.round(((size - sizeleft) / size) * 100);
}

