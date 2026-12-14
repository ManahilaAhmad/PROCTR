import zlib from 'node:zlib';

// Minimal ZIP reader and writer (stored + deflate entries) built on Node's zlib, so the
// grader can look inside student archives without an extra dependency.
// Reads the central directory, which also handles archives that use data
// descriptors. Encrypted, ZIP64 and other compression methods are skipped.

const EOCD_SIGNATURE = 0x06054b50;
const CENTRAL_SIGNATURE = 0x02014b50;
const LOCAL_SIGNATURE = 0x04034b50;

function findEndOfCentralDirectory(buffer) {
  const earliest = Math.max(0, buffer.length - 22 - 0xffff);
  for (let offset = buffer.length - 22; offset >= earliest; offset -= 1) {
    if (buffer.readUInt32LE(offset) === EOCD_SIGNATURE) return offset;
  }
  return -1;
}

/**
 * @returns {{ path: string, data: Buffer }[]} file entries (directories omitted)
 */
export function readZipEntries(buffer, { maxEntries = 500, maxTotalBytes = 20 * 1024 * 1024 } = {}) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 22) throw new Error('Archive is empty or not a ZIP file.');
  const eocd = findEndOfCentralDirectory(buffer);
  if (eocd < 0) throw new Error('Archive is not a valid ZIP file.');

  const entryCount = buffer.readUInt16LE(eocd + 10);
  let pointer = buffer.readUInt32LE(eocd + 16);
  if (entryCount > maxEntries) throw new Error(`Archive has more than ${maxEntries} entries.`);

  const entries = [];
  let totalBytes = 0;
  for (let index = 0; index < entryCount; index += 1) {
    if (pointer + 46 > buffer.length || buffer.readUInt32LE(pointer) !== CENTRAL_SIGNATURE) {
      throw new Error('Archive central directory is corrupt.');
    }
    const flags = buffer.readUInt16LE(pointer + 8);
    const method = buffer.readUInt16LE(pointer + 10);
    const compressedSize = buffer.readUInt32LE(pointer + 20);
    const uncompressedSize = buffer.readUInt32LE(pointer + 24);
    const nameLength = buffer.readUInt16LE(pointer + 28);
    const extraLength = buffer.readUInt16LE(pointer + 30);
    const commentLength = buffer.readUInt16LE(pointer + 32);
    const localOffset = buffer.readUInt32LE(pointer + 42);
    const name = buffer.toString(flags & 0x800 ? 'utf8' : 'latin1', pointer + 46, pointer + 46 + nameLength);
    pointer += 46 + nameLength + extraLength + commentLength;

    const isDirectory = name.endsWith('/') || name.endsWith('\\');
    const encrypted = Boolean(flags & 0x1);
    if (isDirectory || encrypted || (method !== 0 && method !== 8)) continue;
    if (compressedSize === 0xffffffff || uncompressedSize === 0xffffffff) continue; // ZIP64 not supported

    totalBytes += uncompressedSize;
    if (totalBytes > maxTotalBytes) throw new Error('Archive contents exceed the grading size limit.');

    if (localOffset + 30 > buffer.length || buffer.readUInt32LE(localOffset) !== LOCAL_SIGNATURE) {
      throw new Error('Archive local header is corrupt.');
    }
    const localName = buffer.readUInt16LE(localOffset + 26);
    const localExtra = buffer.readUInt16LE(localOffset + 28);
    const dataStart = localOffset + 30 + localName + localExtra;
    const raw = buffer.subarray(dataStart, dataStart + compressedSize);
    if (raw.length !== compressedSize) throw new Error('Archive entry is truncated.');

    const data = method === 0
      ? Buffer.from(raw)
      : zlib.inflateRawSync(raw, { maxOutputLength: Math.max(uncompressedSize, 1) });
    entries.push({ path: name.replace(/\\/g, '/'), data });
  }
  return entries;
}

/**
 * Builds a ZIP archive (deflate) from [path, Buffer|string] pairs. Used to send
 * multi-file programs to Judge0, which takes extra files as a base64 ZIP.
 */
export function createZip(entries) {
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const [name, content] of entries) {
    const data = Buffer.isBuffer(content) ? content : Buffer.from(String(content));
    const compressed = zlib.deflateRawSync(data);
    const nameBuffer = Buffer.from(name, 'utf8');
    const crc = zlib.crc32(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(LOCAL_SIGNATURE, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(0x800, 6);
    local.writeUInt16LE(8, 8); local.writeUInt32LE(crc, 14); local.writeUInt32LE(compressed.length, 18);
    local.writeUInt32LE(data.length, 22); local.writeUInt16LE(nameBuffer.length, 26);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(CENTRAL_SIGNATURE, 0); central.writeUInt16LE(20, 4); central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x800, 8); central.writeUInt16LE(8, 10); central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(compressed.length, 20); central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(nameBuffer.length, 28); central.writeUInt32LE(offset, 42);
    locals.push(local, nameBuffer, compressed);
    centrals.push(central, nameBuffer);
    offset += 30 + nameBuffer.length + compressed.length;
  }
  const centralBuffer = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(EOCD_SIGNATURE, 0); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(centralBuffer.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, centralBuffer, end]);
}
