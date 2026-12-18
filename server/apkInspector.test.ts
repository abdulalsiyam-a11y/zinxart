import test from 'node:test';
import assert from 'node:assert/strict';
import { inspectApkBuffer } from './apkInspector';

function buildMinimalZip(entries: string[]): Buffer {
  const localChunks: Buffer[] = [];
  const centralChunks: Buffer[] = [];
  let offset = 0;

  for (const name of entries) {
    const nameBuf = Buffer.from(name, 'utf8');
    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(nameBuf.length, 26);

    localChunks.push(localHeader, nameBuf);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt32LE(offset, 42);

    centralChunks.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length;
  }

  const centralDir = Buffer.concat(centralChunks);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralDir.length, 12);
  eocd.writeUInt32LE(offset, 16);

  return Buffer.concat([...localChunks, centralDir, eocd]);
}

test('inspectApkBuffer extracts real APK contents from ZIP central directory', () => {
  const zipBuf = buildMinimalZip([
    'AndroidManifest.xml',
    'classes.dex',
    'classes2.dex',
    'lib/arm64-v8a/libnative.so',
    'lib/armeabi-v7a/libnative.so',
    'assets/config.json',
    'META-INF/CERT.RSA',
  ]);

  const result = inspectApkBuffer(zipBuf);
  assert.equal(result.isValidZipArchive, true);
  assert.equal(result.entryCount, 7);
  assert.equal(result.hasManifest, true);
  assert.equal(result.dexCount, 2);
  assert.deepEqual(result.abis, ['arm64-v8a', 'armeabi-v7a']);
  assert.equal(result.hasAssets, true);
  assert.equal(result.isSigned, true);
  assert.ok(result.whatsInsideSummary.some((s) => s.includes('arm64-v8a')));
});

test('inspectApkBuffer falls back cleanly for non-ZIP files', () => {
  const result = inspectApkBuffer(Buffer.from('not-a-zip'));
  assert.equal(result.isValidZipArchive, false);
  assert.equal(result.whatsInsideSummary.length, 2);
});
