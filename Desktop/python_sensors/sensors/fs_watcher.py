import sys
import os
import json
import time
import queue
import shutil
import hashlib
import threading
from watchdog.observers import Observer
from watchdog.events import FileSystemEventHandler

LOG_DIR = r"C:\PROCTR_Exams\offline_logs" if sys.platform == "win32" else os.path.expanduser("~/PROCTR_Exams/offline_logs")
BACKUP_DIR = r"C:\PROCTR_Exams\backups" if sys.platform == "win32" else os.path.expanduser("~/PROCTR_Exams/backups")

def _write_fs_log_file(record: dict):
    """Appends a file system violation record to daily log file."""
    try:
        os.makedirs(LOG_DIR, exist_ok=True)
        date_str = time.strftime("%Y-%m-%d")
        log_path = os.path.join(LOG_DIR, f"fs_log_{date_str}.json")
        records = []
        if os.path.exists(log_path):
            try:
                with open(log_path, "r", encoding="utf-8") as f:
                    records = json.load(f)
            except Exception:
                records = []
        records.append(record)
        with open(log_path, "w", encoding="utf-8") as f:
            json.dump(records, f, indent=2, ensure_ascii=False)
        return log_path
    except Exception as e:
        print(f"[FSWatcher] Could not write log file: {e}")
        return None


def is_office_temp_file(filename):
    """Returns True for Microsoft Office swap files (~$doc.docx, ~WRL0001.tmp) and other temp files."""
    fn = filename.lower()
    return fn.startswith(("~$", "~wrl", "~wrf", "~wrd")) or fn.endswith(".tmp")


# Written into the exam folder by the PROCTR exam editor, not by the student.
PROCTR_FILES = {".proctr_ide_events.jsonl"}

SETTLE_SECONDS = 0.5        # wait for a burst of file events to finish
MAX_BATCH_SECONDS = 3.0     # but never hold a batch longer than this
OLD_FILE_SECONDS = 5.0      # a "new" file whose own dates are older than this was copied in
MAX_HASH_BYTES = 50 * 1024 * 1024


def _key(path):
    return os.path.normcase(os.path.abspath(path))


def _is_under(path, folder):
    return path == folder or path.startswith(folder + os.sep)


class ExamFileEventHandler(FileSystemEventHandler):
    """
    Checks changes in the student's exam folder (H4b).

    The folder is where students write and compile their code, so creating,
    editing, renaming and deleting their own files is allowed. Reported:

    1. A protected file (the teacher's starter code) is deleted. It is restored.
    2. A file is brought in from outside the exam folder. Windows keeps the
       original dates when a file is copied or moved, so a file that appears
       with old dates was not written here. Copies of files already in the
       exam folder are recognised by their content and allowed. The file is
       reported but never deleted, because it could be the student's own work.

    Events are queued and checked together after a short pause, so that an
    editor's save (delete + write) or a move between folders (delete + create)
    is judged by its final result.
    """

    def __init__(self, callback_on_violation, workspace_path):
        super().__init__()
        self.callback = callback_on_violation
        self.root = os.path.abspath(workspace_path)
        # One backup folder per exam folder, so equal file names never mix.
        folder_id = hashlib.sha256(_key(self.root).encode("utf-8")).hexdigest()[:16]
        self.backup_root = os.path.join(BACKUP_DIR, folder_id)
        self.protected = {}        # key -> path as written on disk
        self.known_hashes = set()  # content seen in the exam folder
        self.known_paths = set()   # files seen in the exam folder
        self.lock = threading.RLock()
        self.events = queue.Queue()
        self.thread = None

    # ── Watchdog callbacks: only queue, never block the observer ──────────
    def on_created(self, event):
        self.events.put(("created", event.src_path, None, event.is_directory))

    def on_modified(self, event):
        if not event.is_directory:
            self.events.put(("modified", event.src_path, None, False))

    def on_deleted(self, event):
        # Windows cannot say whether a deleted path was a folder.
        self.events.put(("deleted", event.src_path, None, event.is_directory))

    def on_moved(self, event):
        self.events.put(("moved", event.src_path, event.dest_path, event.is_directory))

    # ── Lifecycle ─────────────────────────────────────────────────────────
    def start(self):
        self.thread = threading.Thread(target=self._run, daemon=True)
        self.thread.start()

    def stop(self):
        if self.thread:
            self.events.put(None)
            self.thread.join(timeout=5)
            self.thread = None

    def _run(self):
        running = True
        while running:
            item = self.events.get()
            batch, deadline = [], time.monotonic() + MAX_BATCH_SECONDS
            while True:
                if item is None:
                    running = False
                    break
                batch.append(item)
                wait = min(SETTLE_SECONDS, deadline - time.monotonic())
                if wait <= 0:
                    break
                try:
                    item = self.events.get(timeout=wait)
                except queue.Empty:
                    break
            if batch:
                try:
                    with self.lock:
                        self._process(batch)
                except Exception as e:
                    print(f"[FSWatcher] Could not check file changes: {e}")

    # ── Baseline and protected files ──────────────────────────────────────
    def add_existing_files(self, protect=False):
        """Remembers what is already in the folder, e.g. after a student rejoins."""
        with self.lock:
            for path in self._files_under(self.root):
                self._remember(path)
            if protect:
                self.protect_files(list(self._files_under(self.root)))
            return len(self.known_paths)

    def protect_files(self, paths):
        """Marks files as protected and keeps a backup of each."""
        with self.lock:
            for path in paths:
                full = os.path.abspath(path)
                if _is_under(_key(full), _key(self.root)) and os.path.isfile(full) and not self._ignored(full):
                    self.protected[_key(full)] = full
                    self._remember(full)
                    self._backup(full)
            return len(self.protected)

    # ── Checks ────────────────────────────────────────────────────────────
    def _process(self, batch):
        now = time.time()
        appeared, touched, deleted = {}, {}, {}
        for action, path, dest, is_directory in batch:
            if action == "moved":
                self._follow_rename(path, dest)
                path = dest
            if action == "deleted":
                deleted[_key(path)] = os.path.abspath(path)
                continue
            files = self._files_under(path) if is_directory else [path]
            for file_path in files:
                if not self._ignored(file_path):
                    (appeared if action == "created" else touched)[_key(file_path)] = os.path.abspath(file_path)

        # Restores come from the last saved version, so back up edits first.
        imported = []
        for key, path in appeared.items():
            if self._was_brought_in(key, path, now):
                imported.append(path)
        for key, path in {**appeared, **touched}.items():
            self._remember(path)
            if key in self.protected and os.path.isfile(path):
                self._backup(path)

        lost = [key for key, path in self.protected.items()
                if not os.path.exists(path) and any(_is_under(key, folder) for folder in deleted)]
        moved_hashes = {self._hash(path) for key, path in appeared.items() if key not in self.protected}
        reported = []
        restored_all = True
        for key in lost:
            path = self.protected[key]
            backup = self._backup_path(path)
            backup_hash = self._hash(backup)
            restored = self._restore(path)
            # Moving starter code elsewhere in the exam folder is normal work:
            # put the original back, but do not report it.
            if restored and backup_hash and backup_hash in moved_hashes:
                continue
            reported.append(path)
            restored_all = restored_all and restored

        if reported:
            result = "restored automatically" if restored_all else "could not be restored"
            self._report("Starter File Deleted", "CRITICAL", "DELETED", reported,
                         f"Student deleted protected starter file(s): {self._names(reported)}. Files were {result}.")
        if imported:
            self._report("File Brought In From Outside", "CRITICAL", "IMPORTED", imported,
                         f"File(s) copied into the exam folder from outside it: {self._names(imported)}.")

    def _was_brought_in(self, key, path, now):
        if key in self.protected or key in self.known_paths:
            return False
        try:
            info = os.stat(path)
        except OSError:
            return False  # already gone again
        if info.st_size == 0 or min(info.st_mtime, info.st_ctime) >= now - OLD_FILE_SECONDS - MAX_BATCH_SECONDS:
            return False
        return self._hash(path) not in self.known_hashes

    def _follow_rename(self, source, destination):
        old, new = _key(source), _key(destination)
        for key in [k for k in self.known_paths if _is_under(k, old)]:
            self.known_paths.discard(key)
            self.known_paths.add(new + key[len(old):])
        for key in [k for k in self.protected if _is_under(k, old)]:
            path = os.path.abspath(destination) + self.protected.pop(key)[len(os.path.abspath(source)):]
            self.protected[_key(path)] = path
            self._backup(path)

    # ── Helpers ───────────────────────────────────────────────────────────
    def _ignored(self, path):
        name = os.path.basename(path)
        return name.lower() in PROCTR_FILES or is_office_temp_file(name)

    def _files_under(self, folder):
        for current, _, files in os.walk(folder):
            for name in files:
                path = os.path.join(current, name)
                if not self._ignored(path):
                    yield path

    def _remember(self, path):
        digest = self._hash(path)
        if digest:
            self.known_hashes.add(digest)
            self.known_paths.add(_key(path))

    def _hash(self, path):
        """Content fingerprint, or None if the file is missing, empty, huge or locked."""
        for attempt in range(3):
            try:
                if not 0 < os.path.getsize(path) <= MAX_HASH_BYTES:
                    return None
                digest = hashlib.sha256()
                with open(path, "rb") as f:
                    for chunk in iter(lambda: f.read(1024 * 1024), b""):
                        digest.update(chunk)
                return digest.hexdigest()
            except PermissionError:
                time.sleep(0.1)  # still being written
            except OSError:
                return None
        return None

    def _backup_path(self, path):
        return os.path.join(self.backup_root, os.path.relpath(path, self.root))

    def _backup(self, path):
        target = self._backup_path(path)
        try:
            os.makedirs(os.path.dirname(target), exist_ok=True)
            shutil.copy2(path, target)
        except OSError as e:
            print(f"[FSWatcher] Could not back up {path}: {e}")

    def _restore(self, path):
        try:
            os.makedirs(os.path.dirname(path), exist_ok=True)
            shutil.copy2(self._backup_path(path), path)
            return True
        except OSError as e:
            print(f"[FSWatcher] Could not restore {path}: {e}")
            return False

    def _names(self, paths):
        names = [os.path.relpath(path, self.root) for path in paths[:5]]
        return ", ".join(names) + (f" and {len(paths) - 5} more" if len(paths) > 5 else "")

    def _report(self, title, severity, action, paths, description):
        now_time = time.strftime("%H:%M:%S")
        _write_fs_log_file({
            "timestamp": time.strftime("%Y-%m-%d %H:%M:%S"),
            "time_str": now_time,
            "violation_code": "H4b",
            "severity": severity,
            "action": action,
            "files": paths,
            "formatted_log": f"at time {now_time} {description}",
        })
        if self.callback:
            self.callback(
                code="H4b",
                title=title,
                severity=severity,
                description=description,
                detected_value=self._names(paths),
                event_key=f"H4b:{action}:{time.time()}",
            )


class FileSystemWatcher:
    """
    Sensor 4: Exam Folder File Watcher (H4b Violation).
    See ExamFileEventHandler for the rules. protect_existing=True also protects
    the files that are already in the folder when the watcher starts.
    """

    def __init__(self, workspace_path, callback_on_violation=None, protect_existing=False):
        self.workspace_path = workspace_path
        self.protect_existing = protect_existing
        self.observer = None
        self.handler = ExamFileEventHandler(callback_on_violation, workspace_path)

    def protect_files(self, paths):
        count = self.handler.protect_files(paths)
        print(f"[FS Sensor] {count} starter file(s) protected.")

    def start(self):
        """Starts watching the exam folder."""
        os.makedirs(self.workspace_path, exist_ok=True)
        existing = self.handler.add_existing_files(protect=self.protect_existing)
        self.handler.start()
        self.observer = Observer()
        self.observer.schedule(self.handler, path=self.workspace_path, recursive=True)
        self.observer.start()
        print(f"[FS Sensor] Monitoring exam folder: {self.workspace_path} ({existing} existing file(s))")

    def stop(self):
        if self.observer:
            self.observer.stop()
            self.observer.join()
            self.observer = None
            self.handler.stop()
