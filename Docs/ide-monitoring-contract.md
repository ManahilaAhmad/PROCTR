# PROCTR IDE Monitoring Contract

This document defines the first version of the event contract between the
custom IDE monitoring extension and the PROCTR desktop application.

## Session events

- `session_started`
- `session_heartbeat`
- `session_ended`

## Workspace and file events

- `workspace_opened`
- `file_opened`
- `file_created`
- `file_changed`
- `file_saved`
- `file_deleted`

Each file event should include a workspace-relative path. It must not include
the full file contents by default.

## Editing events

- `copy_requested`
- `paste_blocked`
- `cut_requested`
- `undo_requested`
- `redo_requested`

Copy remains allowed. Incoming paste is blocked. The event should record the
timestamp, workspace-relative file path when available, and the source inside
the IDE such as editor or terminal.

## Development activity events

- `terminal_command_started`
- `build_started`
- `test_started`
- `debug_started`
- `run_started`

Command text should be treated as sensitive and logged only if required by the
exam policy.

## Typing metrics

The extension should send aggregate metrics rather than raw keystrokes:

- characters inserted
- characters deleted
- active editing duration
- pause duration
- approximate typing rate

## Common event envelope

```json
{
  "eventType": "file_saved",
  "sessionId": "session-id",
  "timestamp": "2026-10-14T00:00:00.000Z",
  "workspaceId": "workspace-id",
  "filePath": "src/main.cpp",
  "source": "editor"
}
```

The extension will send events to the local PROCTR desktop bridge. The bridge
will add authentication and forward accepted events to the existing backend.
