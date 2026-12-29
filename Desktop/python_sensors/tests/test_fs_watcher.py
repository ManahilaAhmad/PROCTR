import os
import shutil
import sys
import tempfile
import time
import unittest
from unittest import mock

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))

from python_sensors.sensors import fs_watcher
from python_sensors.sensors.fs_watcher import FileSystemWatcher

SETTLE = 1.6  # longer than the watcher's own pause


def write(path, text, age_seconds=0):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)
    if age_seconds:
        old = time.time() - age_seconds
        os.utime(path, (old, old))
    return path


class TestFileWatcher(unittest.TestCase):
    """Runs the real watcher on temporary folders."""

    def setUp(self):
        self.temp = tempfile.mkdtemp()
        self.exam = os.path.join(self.temp, "exam")
        self.outside = os.path.join(self.temp, "outside")
        self.submissions = os.path.join(self.exam, "Submissions")
        self.starter = os.path.join(self.exam, "starter_code")
        for folder in (self.submissions, self.starter, self.outside):
            os.makedirs(folder)
        patches = [mock.patch.object(fs_watcher, "BACKUP_DIR", os.path.join(self.temp, "backups")),
                   mock.patch.object(fs_watcher, "LOG_DIR", os.path.join(self.temp, "logs"))]
        for patch in patches:
            patch.start()
            self.addCleanup(patch.stop)
        self.reports = []
        self.watcher = FileSystemWatcher(self.exam, lambda **report: self.reports.append(report))
        self.addCleanup(shutil.rmtree, self.temp, True)
        self.addCleanup(self.watcher.stop)

    def start(self):
        self.watcher.start()
        time.sleep(0.3)

    def titles(self):
        time.sleep(SETTLE)
        return [report["title"] for report in self.reports]

    def add_starter(self, *names):
        paths = [write(os.path.join(self.starter, name), f"starter {name}") for name in names]
        self.watcher.protect_files(paths)
        time.sleep(SETTLE)
        return paths

    def test_normal_student_work_is_kept_and_not_reported(self):
        self.start()
        source = write(os.path.join(self.submissions, "answer.c"), "int main() { return 0; }")
        binary = write(os.path.join(self.submissions, "answer.exe"), "first build")
        time.sleep(SETTLE)
        write(source, "int main() { return 1; }")
        os.remove(binary)                          # a rebuild replaces the old output
        write(binary, "second build")
        write(os.path.join(self.submissions, "notes.db"), "student database")
        renamed = os.path.join(self.submissions, "final.c")
        os.rename(source, renamed)
        scratch = write(os.path.join(self.exam, "scratch.txt"), "temporary")
        time.sleep(SETTLE)
        os.remove(scratch)
        self.assertEqual(self.titles(), [])
        self.assertTrue(os.path.exists(renamed) and os.path.exists(binary))
        self.assertFalse(os.path.exists(scratch))

    def test_file_copied_from_outside_is_reported_but_not_deleted(self):
        self.start()
        cheat = write(os.path.join(self.outside, "solution.py"), "print('leaked')", age_seconds=3600)
        target = os.path.join(self.submissions, "solution.py")
        shutil.copy2(cheat, target)
        self.assertEqual(self.titles(), ["File Brought In From Outside"])
        self.assertIn("solution.py", self.reports[0]["description"])
        self.assertTrue(os.path.exists(target))

    def test_folder_moved_in_is_reported_once(self):
        for name in ("a.py", "b.py"):
            write(os.path.join(self.outside, "old", name), f"code {name}", age_seconds=3600)
        self.start()
        shutil.move(os.path.join(self.outside, "old"), os.path.join(self.submissions, "old"))
        self.assertEqual(self.titles(), ["File Brought In From Outside"])
        self.assertIn("a.py", self.reports[0]["description"])
        self.assertIn("b.py", self.reports[0]["description"])

    def test_copy_of_an_exam_file_is_allowed(self):
        existing = write(os.path.join(self.starter, "template.py"), "template", age_seconds=3600)
        self.start()
        shutil.copy2(existing, os.path.join(self.submissions, "answer.py"))
        self.assertEqual(self.titles(), [])

    def test_deleted_starter_file_is_restored_and_reported(self):
        self.start()
        first, _ = self.add_starter("main.py", "helper.py")
        write(first, "edited by the student")
        time.sleep(SETTLE)
        os.remove(first)
        self.assertEqual(self.titles(), ["Starter File Deleted"])
        with open(first, encoding="utf-8") as f:
            self.assertEqual(f.read(), "edited by the student")

    def test_deleted_starter_folder_is_restored(self):
        self.start()
        paths = self.add_starter("main.py", os.path.join("lib", "util.py"))
        shutil.rmtree(self.starter)
        self.assertIn("Starter File Deleted", self.titles())
        self.assertTrue(all(os.path.exists(path) for path in paths))
        self.assertEqual(set(self.titles()), {"Starter File Deleted"})

    def test_moving_starter_file_to_submissions_is_not_reported(self):
        self.start()
        path, = self.add_starter("main.py")
        moved = os.path.join(self.submissions, "main.py")
        os.rename(path, moved)
        self.assertEqual(self.titles(), [])
        self.assertTrue(os.path.exists(path) and os.path.exists(moved))

    def test_same_file_name_in_two_exam_folders_keeps_separate_backups(self):
        other_exam = os.path.join(self.temp, "exam2")
        other_file = write(os.path.join(other_exam, "starter_code", "main.py"), "other exam")
        other = FileSystemWatcher(other_exam, None)
        other.protect_files([other_file])
        self.start()
        path, = self.add_starter("main.py")
        os.remove(path)
        self.titles()
        with open(path, encoding="utf-8") as f:
            self.assertEqual(f.read(), "starter main.py")

    def test_protection_ignores_paths_outside_the_exam_folder(self):
        outside = write(os.path.join(self.outside, "private.txt"), "private")
        self.assertEqual(self.watcher.handler.protect_files([outside]), 0)


if __name__ == "__main__":
    unittest.main()
