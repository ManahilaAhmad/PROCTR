import os
from python_sensors.sensors.fs_watcher import FileSystemWatcher

class FileSystemSensor:
    """
    Sensor 4: Exam Folder File Watcher (H4b Violation)
    Delegates to FileSystemWatcher.
    """

    def __init__(self, workspace_path, violation_callback):
        self.watcher = FileSystemWatcher(workspace_path=workspace_path, callback_on_violation=violation_callback)

    def protect_files(self, paths):
        self.watcher.protect_files(paths)

    def start(self):
        self.watcher.start()

    def stop(self):
        self.watcher.stop()
