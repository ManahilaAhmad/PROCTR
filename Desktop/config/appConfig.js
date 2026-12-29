module.exports = {
  APP_NAME: "PROCTR Desktop",
  VERSION: "1.0.0",
  DEFAULT_API_URL: process.env.PROCTR_API_BASE || "https://127.0.0.1:5000/api",
  DEFAULT_WS_URL: (process.env.PROCTR_API_BASE || "https://127.0.0.1:5000/api").replace(/^http/, "ws").replace(/\/api\/?$/, ""),
  EXAM_BASE_DIR: "C:\\PROCTR_Exams",
  // Public halves of the backend's TRANSPORT_* keys (backend/.env). Pinned here so the
  // app only trusts files from, and sends submissions to, the real PROCTR backend.
  // If the backend keys are regenerated, update both values.
  TRANSPORT_PUBLIC_KEYS: {
    x25519: "QcFDjgl/XAKZHST3GYqChZRV8Rmt8WgAQX7q6qY9hEI=",
    ed25519: "h1YfyW6DsFi5mVIekt771aEj2ruCa6bRM17nbD4Rv6k="
  },
  IPC_EVENTS: {
    SENSOR_EVENT: "sensor-event",
    CLOSE_WARNING: "app-close-warning",
    START_EXAM: "start-exam",
    STOP_SENSORS: "stop-sensors"
  }
};
