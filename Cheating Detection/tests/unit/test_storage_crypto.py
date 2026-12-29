"""Encrypted storage format (shared with PROCTR's backend/service/fileCrypto.js)."""

from __future__ import annotations

import base64
import os

import pytest

from app.core.exceptions import StorageError
from app.storage.crypto import MAGIC, FileCipher, is_encrypted


def make_cipher() -> FileCipher:
    return FileCipher(base64.b64encode(os.urandom(32)).decode())


def test_round_trip_and_format() -> None:
    cipher = make_cipher()
    stored = cipher.encrypt(b"print('hello')")
    assert stored.startswith(MAGIC)
    assert b"hello" not in stored
    assert is_encrypted(stored)
    assert cipher.decrypt(stored) == b"print('hello')"


def test_unencrypted_data_is_returned_unchanged() -> None:
    assert make_cipher().decrypt(b"older plaintext file") == b"older plaintext file"


def test_tampering_and_wrong_key_are_rejected() -> None:
    cipher = make_cipher()
    stored = bytearray(cipher.encrypt(b"secret code"))
    stored[-20] ^= 1
    with pytest.raises(StorageError):
        cipher.decrypt(bytes(stored))
    with pytest.raises(StorageError):
        make_cipher().decrypt(cipher.encrypt(b"secret code"))


def test_key_must_be_32_bytes() -> None:
    with pytest.raises(StorageError):
        FileCipher(base64.b64encode(b"short").decode())
