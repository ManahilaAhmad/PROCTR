"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
var uuid_exports = {};
__export(uuid_exports, {
  generateUuid: () => generateUuid
});
module.exports = __toCommonJS(uuid_exports);
function generateUuid() {
  if (typeof crypto.randomUUID === "function") {
    return crypto.randomUUID.bind(crypto)();
  }
  const _data = new Uint8Array(16);
  const _hex = [];
  for (let i2 = 0; i2 < 256; i2++) {
    _hex.push(i2.toString(16).padStart(2, "0"));
  }
  crypto.getRandomValues(_data);
  _data[6] = _data[6] & 15 | 64;
  _data[8] = _data[8] & 63 | 128;
  let i = 0;
  let result = "";
  result += _hex[_data[i++]];
  result += _hex[_data[i++]];
  result += _hex[_data[i++]];
  result += _hex[_data[i++]];
  result += "-";
  result += _hex[_data[i++]];
  result += _hex[_data[i++]];
  result += "-";
  result += _hex[_data[i++]];
  result += _hex[_data[i++]];
  result += "-";
  result += _hex[_data[i++]];
  result += _hex[_data[i++]];
  result += "-";
  result += _hex[_data[i++]];
  result += _hex[_data[i++]];
  result += _hex[_data[i++]];
  result += _hex[_data[i++]];
  result += _hex[_data[i++]];
  result += _hex[_data[i++]];
  return result;
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  generateUuid
});
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiQzpcXFVzZXJzXFxtYW5haFxcRG93bmxvYWRzXFxQUk9DVFIgUHJvamVjdFxcRGVza3RvcFxccHJvY3RyLWNvZGUtb3NzXFxleHRlbnNpb25zXFxtZXJtYWlkLW1hcmtkb3duLWZlYXR1cmVzXFxzcmNcXHV0aWxcXHV1aWQudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIi8qLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXHJcbiAqICBDb3B5cmlnaHQgKGMpIE1pY3Jvc29mdCBDb3Jwb3JhdGlvbi4gQWxsIHJpZ2h0cyByZXNlcnZlZC5cclxuICogIExpY2Vuc2VkIHVuZGVyIHRoZSBNSVQgTGljZW5zZS4gU2VlIExpY2Vuc2UudHh0IGluIHRoZSBwcm9qZWN0IHJvb3QgZm9yIGxpY2Vuc2UgaW5mb3JtYXRpb24uXHJcbiAqLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0qL1xyXG5cclxuLyoqXHJcbiAqIENvcGllZCBmcm9tIHNyYy92cy9iYXNlL2NvbW1vbi91dWlkLnRzXHJcbiAqL1xyXG5leHBvcnQgZnVuY3Rpb24gZ2VuZXJhdGVVdWlkKCk6IHN0cmluZyB7XHJcblx0Ly8gdXNlIGByYW5kb21VVUlEYCBpZiBwb3NzaWJsZVxyXG5cdGlmICh0eXBlb2YgY3J5cHRvLnJhbmRvbVVVSUQgPT09ICdmdW5jdGlvbicpIHtcclxuXHRcdC8vIHNlZSBodHRwczovL2RldmVsb3Blci5tb3ppbGxhLm9yZy9lbi1VUy9kb2NzL1dlYi9BUEkvV2luZG93L2NyeXB0b1xyXG5cdFx0Ly8gPiBBbHRob3VnaCBjcnlwdG8gaXMgYXZhaWxhYmxlIG9uIGFsbCB3aW5kb3dzLCB0aGUgcmV0dXJuZWQgQ3J5cHRvIG9iamVjdCBvbmx5IGhhcyBvbmVcclxuXHRcdC8vID4gdXNhYmxlIGZlYXR1cmUgaW4gaW5zZWN1cmUgY29udGV4dHM6IHRoZSBnZXRSYW5kb21WYWx1ZXMoKSBtZXRob2QuXHJcblx0XHQvLyA+IEluIGdlbmVyYWwsIHlvdSBzaG91bGQgdXNlIHRoaXMgQVBJIG9ubHkgaW4gc2VjdXJlIGNvbnRleHRzLlxyXG5cclxuXHRcdHJldHVybiBjcnlwdG8ucmFuZG9tVVVJRC5iaW5kKGNyeXB0bykoKTtcclxuXHR9XHJcblxyXG5cdC8vIHByZXAtd29ya1xyXG5cdGNvbnN0IF9kYXRhID0gbmV3IFVpbnQ4QXJyYXkoMTYpO1xyXG5cdGNvbnN0IF9oZXg6IHN0cmluZ1tdID0gW107XHJcblx0Zm9yIChsZXQgaSA9IDA7IGkgPCAyNTY7IGkrKykge1xyXG5cdFx0X2hleC5wdXNoKGkudG9TdHJpbmcoMTYpLnBhZFN0YXJ0KDIsICcwJykpO1xyXG5cdH1cclxuXHJcblx0Ly8gZ2V0IGRhdGFcclxuXHRjcnlwdG8uZ2V0UmFuZG9tVmFsdWVzKF9kYXRhKTtcclxuXHJcblx0Ly8gc2V0IHZlcnNpb24gYml0c1xyXG5cdF9kYXRhWzZdID0gKF9kYXRhWzZdICYgMHgwZikgfCAweDQwO1xyXG5cdF9kYXRhWzhdID0gKF9kYXRhWzhdICYgMHgzZikgfCAweDgwO1xyXG5cclxuXHQvLyBwcmludCBhcyBzdHJpbmdcclxuXHRsZXQgaSA9IDA7XHJcblx0bGV0IHJlc3VsdCA9ICcnO1xyXG5cdHJlc3VsdCArPSBfaGV4W19kYXRhW2krK11dO1xyXG5cdHJlc3VsdCArPSBfaGV4W19kYXRhW2krK11dO1xyXG5cdHJlc3VsdCArPSBfaGV4W19kYXRhW2krK11dO1xyXG5cdHJlc3VsdCArPSBfaGV4W19kYXRhW2krK11dO1xyXG5cdHJlc3VsdCArPSAnLSc7XHJcblx0cmVzdWx0ICs9IF9oZXhbX2RhdGFbaSsrXV07XHJcblx0cmVzdWx0ICs9IF9oZXhbX2RhdGFbaSsrXV07XHJcblx0cmVzdWx0ICs9ICctJztcclxuXHRyZXN1bHQgKz0gX2hleFtfZGF0YVtpKytdXTtcclxuXHRyZXN1bHQgKz0gX2hleFtfZGF0YVtpKytdXTtcclxuXHRyZXN1bHQgKz0gJy0nO1xyXG5cdHJlc3VsdCArPSBfaGV4W19kYXRhW2krK11dO1xyXG5cdHJlc3VsdCArPSBfaGV4W19kYXRhW2krK11dO1xyXG5cdHJlc3VsdCArPSAnLSc7XHJcblx0cmVzdWx0ICs9IF9oZXhbX2RhdGFbaSsrXV07XHJcblx0cmVzdWx0ICs9IF9oZXhbX2RhdGFbaSsrXV07XHJcblx0cmVzdWx0ICs9IF9oZXhbX2RhdGFbaSsrXV07XHJcblx0cmVzdWx0ICs9IF9oZXhbX2RhdGFbaSsrXV07XHJcblx0cmVzdWx0ICs9IF9oZXhbX2RhdGFbaSsrXV07XHJcblx0cmVzdWx0ICs9IF9oZXhbX2RhdGFbaSsrXV07XHJcblx0cmV0dXJuIHJlc3VsdDtcclxufVxyXG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBUU8sU0FBUyxlQUF1QjtBQUV0QyxNQUFJLE9BQU8sT0FBTyxlQUFlLFlBQVk7QUFNNUMsV0FBTyxPQUFPLFdBQVcsS0FBSyxNQUFNLEVBQUU7QUFBQSxFQUN2QztBQUdBLFFBQU0sUUFBUSxJQUFJLFdBQVcsRUFBRTtBQUMvQixRQUFNLE9BQWlCLENBQUM7QUFDeEIsV0FBU0EsS0FBSSxHQUFHQSxLQUFJLEtBQUtBLE1BQUs7QUFDN0IsU0FBSyxLQUFLQSxHQUFFLFNBQVMsRUFBRSxFQUFFLFNBQVMsR0FBRyxHQUFHLENBQUM7QUFBQSxFQUMxQztBQUdBLFNBQU8sZ0JBQWdCLEtBQUs7QUFHNUIsUUFBTSxDQUFDLElBQUssTUFBTSxDQUFDLElBQUksS0FBUTtBQUMvQixRQUFNLENBQUMsSUFBSyxNQUFNLENBQUMsSUFBSSxLQUFRO0FBRy9CLE1BQUksSUFBSTtBQUNSLE1BQUksU0FBUztBQUNiLFlBQVUsS0FBSyxNQUFNLEdBQUcsQ0FBQztBQUN6QixZQUFVLEtBQUssTUFBTSxHQUFHLENBQUM7QUFDekIsWUFBVSxLQUFLLE1BQU0sR0FBRyxDQUFDO0FBQ3pCLFlBQVUsS0FBSyxNQUFNLEdBQUcsQ0FBQztBQUN6QixZQUFVO0FBQ1YsWUFBVSxLQUFLLE1BQU0sR0FBRyxDQUFDO0FBQ3pCLFlBQVUsS0FBSyxNQUFNLEdBQUcsQ0FBQztBQUN6QixZQUFVO0FBQ1YsWUFBVSxLQUFLLE1BQU0sR0FBRyxDQUFDO0FBQ3pCLFlBQVUsS0FBSyxNQUFNLEdBQUcsQ0FBQztBQUN6QixZQUFVO0FBQ1YsWUFBVSxLQUFLLE1BQU0sR0FBRyxDQUFDO0FBQ3pCLFlBQVUsS0FBSyxNQUFNLEdBQUcsQ0FBQztBQUN6QixZQUFVO0FBQ1YsWUFBVSxLQUFLLE1BQU0sR0FBRyxDQUFDO0FBQ3pCLFlBQVUsS0FBSyxNQUFNLEdBQUcsQ0FBQztBQUN6QixZQUFVLEtBQUssTUFBTSxHQUFHLENBQUM7QUFDekIsWUFBVSxLQUFLLE1BQU0sR0FBRyxDQUFDO0FBQ3pCLFlBQVUsS0FBSyxNQUFNLEdBQUcsQ0FBQztBQUN6QixZQUFVLEtBQUssTUFBTSxHQUFHLENBQUM7QUFDekIsU0FBTztBQUNSOyIsCiAgIm5hbWVzIjogWyJpIl0KfQo=
