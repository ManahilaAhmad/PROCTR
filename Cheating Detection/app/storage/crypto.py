"""AES-256-GCM encryption for stored files, same format as PROCTR's backend/service/fileCrypto.js.

Layout: MAGIC | 12-byte IV | ciphertext | 16-byte tag. Files without MAGIC are returned unchanged.
"""

from __future__ import annotations

import base64
import os

from cryptography.exceptions import InvalidTag
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

from app.core.exceptions import StorageError

MAGIC = b"PROCTR-ENC1\n"
IV_BYTES = 12
TAG_BYTES = 16


class FileCipher:
    def __init__(self, key_base64: str) -> None:
        key = base64.b64decode(key_base64.strip() or "")
        if len(key) != 32:
            raise StorageError("STORAGE_ENCRYPTION_KEY must be 32 bytes, base64 encoded.")
        self._aead = AESGCM(key)

    def encrypt(self, plaintext: bytes) -> bytes:
        iv = os.urandom(IV_BYTES)
        return MAGIC + iv + self._aead.encrypt(iv, plaintext, MAGIC)

    def decrypt(self, stored: bytes) -> bytes:
        if not is_encrypted(stored):
            return stored
        iv = stored[len(MAGIC) : len(MAGIC) + IV_BYTES]
        try:
            return self._aead.decrypt(iv, stored[len(MAGIC) + IV_BYTES :], MAGIC)
        except InvalidTag as exc:
            raise StorageError("Stored file failed its integrity check (wrong key or tampered file).") from exc


def is_encrypted(data: bytes) -> bool:
    return len(data) >= len(MAGIC) + IV_BYTES + TAG_BYTES and data.startswith(MAGIC)
