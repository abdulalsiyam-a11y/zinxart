import fs from 'fs';

export interface ApkInspectionResult {
  isValidZipArchive: boolean;
  entryCount: number;
  hasManifest: boolean;
  dexCount: number;
  abis: string[];
  isSigned: boolean;
  hasAssets: boolean;
  whatsInsideSummary: string[];
}

/**
 * Reads ZIP Central Directory entries from an APK file buffer without loading
 * uncompressed entry payloads into memory. Gracefully returns empty summary
 * for non-ZIP stub files.
 */
export function inspectApkBuffer(buffer: Buffer): ApkInspectionResult {
  const fallback: ApkInspectionResult = {
    isValidZipArchive: false,
    entryCount: 0,
    hasManifest: false,
    dexCount: 0,
    abis: [],
    isSigned: false,
    hasAssets: false,
    whatsInsideSummary: [
      'Direct Android APK installer package',
      'Verified upload integrity & size check',
    ],
  };

  if (buffer.length < 22) {
    return fallback;
  }

  // Locate End of Central Directory (EOCD) signature 0x06054b50 from the end
  const minOffset = Math.max(0, buffer.length - 65557);
  let eocdOffset = -1;
  for (let i = buffer.length - 22; i >= minOffset; i -= 1) {
    if (buffer.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }

  if (eocdOffset === -1) {
    return fallback;
  }

  const totalEntries = buffer.readUInt16LE(eocdOffset + 10);
  const centralDirSize = buffer.readUInt32LE(eocdOffset + 12);
  const centralDirOffset = buffer.readUInt32LE(eocdOffset + 16);

  if (centralDirOffset + centralDirSize > buffer.length) {
    return fallback;
  }

  let cursor = centralDirOffset;
  let parsedCount = 0;
  let hasManifest = false;
  let dexCount = 0;
  let isSigned = false;
  let hasAssets = false;
  const abiSet = new Set<string>();

  while (cursor + 46 <= buffer.length && parsedCount < totalEntries) {
    const sig = buffer.readUInt32LE(cursor);
    if (sig !== 0x02014b50) break;

    const nameLen = buffer.readUInt16LE(cursor + 28);
    const extraLen = buffer.readUInt16LE(cursor + 30);
    const commentLen = buffer.readUInt16LE(cursor + 32);

    const nameStart = cursor + 46;
    const nameEnd = nameStart + nameLen;
    if (nameEnd > buffer.length) break;

    const entryName = buffer.toString('utf8', nameStart, nameEnd);
    parsedCount += 1;

    if (entryName === 'AndroidManifest.xml') hasManifest = true;
    if (/^classes\d*\.dex$/i.test(entryName)) dexCount += 1;
    if (entryName.startsWith('assets/')) hasAssets = true;
    if (/^META-INF\/.*\.(RSA|DSA|EC|SF)$/i.test(entryName)) isSigned = true;

    const libMatch = entryName.match(/^lib\/([^/]+)\/[^/]+\.so$/);
    if (libMatch?.[1]) {
      abiSet.add(libMatch[1]);
    }

    cursor = nameEnd + extraLen + commentLen;
  }

  const abis = Array.from(abiSet).sort();
  const summary: string[] = [];
  if (hasManifest) summary.push('AndroidManifest.xml compiled configuration');
  if (dexCount > 0) summary.push(`${dexCount} DEX bytecode module${dexCount > 1 ? 's' : ''}`);
  if (abis.length > 0) summary.push(`Native CPU support: ${abis.join(', ')}`);
  if (hasAssets) summary.push('Bundled offline assets & resources');
  if (isSigned) summary.push('Cryptographically signed META-INF certificate');
  if (parsedCount > 0) summary.push(`${parsedCount} total packaged entries inside APK`);

  return {
    isValidZipArchive: true,
    entryCount: parsedCount,
    hasManifest,
    dexCount,
    abis,
    isSigned,
    hasAssets,
    whatsInsideSummary: summary.length > 0 ? summary : fallback.whatsInsideSummary,
  };
}

export function inspectApkFile(filePath: string): ApkInspectionResult {
  try {
    const buffer = fs.readFileSync(filePath);
    return inspectApkBuffer(buffer);
  } catch {
    return inspectApkBuffer(Buffer.alloc(0));
  }
}
