/**
 * Why a file does not meet `accept` (file extensions such as ".csv") and
 * `maxSizeMB`, or null when it does. Applied to dropped and chosen files alike:
 * a file chooser's `accept` is only a hint, and drops bypass it entirely.
 */
export function fileRejection(file: File, accept: string, maxSizeMB?: number): string | null {
  const extensions = accept
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter((s) => s.startsWith('.'));
  const name = file.name.toLowerCase();
  if (extensions.length > 0 && !extensions.some((ext) => name.endsWith(ext))) {
    return `"${file.name}" is not an accepted file type (${extensions.join(', ')}).`;
  }
  if (maxSizeMB !== undefined && file.size > maxSizeMB * 1024 * 1024) {
    return `"${file.name}" is larger than ${maxSizeMB} MB.`;
  }
  return null;
}
