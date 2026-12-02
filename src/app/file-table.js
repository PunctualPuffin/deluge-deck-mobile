import { filePercent } from '../../server/hosted-contracts.mjs';

// Deluge 2 sets file priorities 0 (skip) to 7 (high); other clients may use
// the values in between, which map to the nearest of Deck's four choices.
export const FILE_PRIORITIES = [[0, 'Skip'], [1, 'Low'], [4, 'Normal'], [7, 'High']];
export const priorityChoice = (value) => {
  const priority = Number(value ?? 4);
  if (priority <= 0) return 0;
  if (priority <= 3) return 1;
  return priority === 4 ? 4 : 7;
};
// One row per folder and file, in tree order. Paths are sorted by code point,
// which keeps every folder's contents together. Folder rows add up the size,
// progress and priorities of the files inside them.
export function fileTableRows(files) {
  const folders = new Map();
  const rows = [];
  const order = files.map((file, position) => [String(file.path || ''), position])
    .sort(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0));
  for (const [path, position] of order) {
    const file = files[position];
    const parts = path.split('/').filter(Boolean);
    const dirs = parts.slice(0, -1);
    const size = Math.max(0, Number(file.size) || 0);
    const percent = file.percent ?? filePercent(file.progress);
    const priority = priorityChoice(file.priority);
    const ancestors = [];
    dirs.forEach((name, depth) => {
      const folderPath = dirs.slice(0, depth + 1).join('/');
      let folder = folders.get(folderPath);
      if (!folder) {
        folder = { type: 'folder', path: folderPath, name, depth, ancestors: [...ancestors], size: 0, done: 0, priorities: new Set(), positions: [] };
        folders.set(folderPath, folder);
        rows.push(folder);
      }
      folder.size += size;
      folder.done += (size * percent) / 100;
      folder.priorities.add(priority);
      folder.positions.push(position);
      ancestors.push(folderPath);
    });
    rows.push({ type: 'file', file, position, path, name: parts.at(-1) || path, depth: dirs.length, ancestors, size, percent, priority });
  }
  for (const folder of folders.values()) {
    folder.percent = folder.size ? (folder.done / folder.size) * 100 : 100;
    folder.priority = folder.priorities.size === 1 ? [...folder.priorities][0] : null;
  }
  return rows;
}
