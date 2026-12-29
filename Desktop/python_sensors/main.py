import sys
import os
import time
import argparse
import atexit
import signal

# Force stdout & stderr to UTF-8 encoding on Windows to prevent CP1252 charmap crashes with emojis/symbols
if sys.platform == "win32":
    try:
        sys.stdout.reconfigure(encoding='utf-8')
        sys.stderr.reconfigure(encoding='utf-8')
        sys.stdin.reconfigure(encoding='utf-8')  # Electron sends commands as UTF-8
    except Exception:
        pass

# Insert Desktop/ folder (parent of python_sensors) so 'from python_sensors.x import y' works
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from python_sensors.controllers.sensorController import SensorController

def is_admin():
    """Checks if current process has Windows Administrator privileges."""
    try:
        import ctypes
        return ctypes.windll.shell32.IsUserAnAdmin() != 0
    except Exception:
        return False

def ensure_admin_elevation():
    """Prompts Windows UAC to automatically re-launch script as Administrator if needed in production."""
    if os.environ.get("PROCTR_DEV_MODE", "1") == "1":
        return
    if sys.platform == "win32" and not is_admin():
        try:
            print("[PROCTR] Requesting Windows Administrator Elevation (UAC Prompt)...")
            import ctypes
            script_path = os.path.abspath(sys.argv[0])
            params = f'"{script_path}" ' + " ".join([f'"{a}"' for a in sys.argv[1:]])
            ret = ctypes.windll.shell32.ShellExecuteW(None, "runas", sys.executable, params, None, 1)
            if ret > 32:
                sys.exit(0)
        except Exception as e:
            print(f"[PROCTR Note] Auto-elevation note: {e}")

if __name__ == "__main__":
    ensure_admin_elevation()

    parser = argparse.ArgumentParser(description="PROCTR Background OS Sensor Engine (MVC Backend)")
    parser.add_argument("--exam_id", type=str, default="1", help="Exam ID")
    parser.add_argument("--student_id", type=str, default="101", help="Student ID")
    parser.add_argument("--allowed_subnet", type=str, default="192.168.18.0/24", help="Allowed lab IPv4 CIDR")
    parser.add_argument("--whitelist", type=str, default="", help="Comma-separated whitelisted processes")

    parser.add_argument("--workspace", type=str, default="", help="Exam folder the student works in")

    args = parser.parse_args()

    custom_whitelist = [p.strip() for p in args.whitelist.split(",") if p.strip()] if args.whitelist else None

    controller = SensorController(
        exam_id=args.exam_id,
        student_id=args.student_id,
        custom_whitelist=custom_whitelist,
        allowed_subnet=args.allowed_subnet,
        workspace_path=args.workspace or None
    )

    def cleanup_on_exit(sig=None, frame=None):
        try:
            controller.stop()
        except Exception:
            pass
        try:
            from python_sensors.restore_network_defaults import restore_all
            restore_all()
        except Exception:
            pass

    atexit.register(cleanup_on_exit)
    try:
        signal.signal(signal.SIGINT, cleanup_on_exit)
        signal.signal(signal.SIGTERM, cleanup_on_exit)
        if hasattr(signal, "SIGBREAK"):
            signal.signal(signal.SIGBREAK, cleanup_on_exit)
    except Exception:
        pass

    controller.start()

    try:
        while True:
            time.sleep(1.0)
    except (KeyboardInterrupt, SystemExit):
        controller.stop()
