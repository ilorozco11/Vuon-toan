// Keep the existing 2 MB limit on actual content. Older exports used two-space
// indentation, so allow bounded whitespace overhead and measure compact UTF-8.
export const LOCAL_BACKUP_BYTES = 2_000_000;
const MAX_LEGACY_FILE_BYTES = 2 * LOCAL_BACKUP_BYTES;
const tooLarge = () => Error('Tệp quá lớn. Hãy chọn bản sao lưu dưới 2 MB.');

export async function readLocalBackup(file) {
  if (file.size > MAX_LEGACY_FILE_BYTES) throw tooLarge();
  const data = JSON.parse(await file.text());
  if (file.size > LOCAL_BACKUP_BYTES && new Blob([JSON.stringify(data)]).size > LOCAL_BACKUP_BYTES)
    throw tooLarge();
  return data;
}
