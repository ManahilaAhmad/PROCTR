"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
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
var __decorateClass = (decorators, target, key, kind) => {
  var result = kind > 1 ? void 0 : kind ? __getOwnPropDesc(target, key) : target;
  for (var i = decorators.length - 1, decorator; i >= 0; i--)
    if (decorator = decorators[i])
      result = (kind ? decorator(target, key, result) : decorator(result)) || result;
  if (kind && result) __defProp(target, key, result);
  return result;
};
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);
var remoteSource_exports = {};
__export(remoteSource_exports, {
  getRemoteSourceActions: () => getRemoteSourceActions,
  pickRemoteSource: () => pickRemoteSource
});
module.exports = __toCommonJS(remoteSource_exports);
var import_vscode = require("vscode");
var import_decorators = require("./decorators");
async function getQuickPickResult(quickpick) {
  const listeners = [];
  const result = await new Promise((c) => {
    listeners.push(
      quickpick.onDidAccept(() => c(quickpick.selectedItems[0])),
      quickpick.onDidHide(() => c(void 0))
    );
    quickpick.show();
  });
  quickpick.hide();
  listeners.forEach((l) => l.dispose());
  return result;
}
class RemoteSourceProviderQuickPick {
  constructor(provider) {
    this.provider = provider;
    __publicField(this, "disposables", []);
    __publicField(this, "isDisposed", false);
    __publicField(this, "quickpick");
  }
  dispose() {
    this.disposables.forEach((d) => d.dispose());
    this.disposables = [];
    this.quickpick = void 0;
    this.isDisposed = true;
  }
  ensureQuickPick() {
    if (!this.quickpick) {
      this.quickpick = import_vscode.window.createQuickPick();
      this.disposables.push(this.quickpick);
      this.quickpick.ignoreFocusOut = true;
      this.disposables.push(this.quickpick.onDidHide(() => this.dispose()));
      if (this.provider.supportsQuery) {
        this.quickpick.placeholder = this.provider.placeholder ?? import_vscode.l10n.t("Repository name (type to search)");
        this.disposables.push(this.quickpick.onDidChangeValue(this.onDidChangeValue, this));
      } else {
        this.quickpick.placeholder = this.provider.placeholder ?? import_vscode.l10n.t("Repository name");
      }
    }
  }
  onDidChangeValue() {
    this.query();
  }
  async query() {
    try {
      if (this.isDisposed) {
        return;
      }
      this.ensureQuickPick();
      this.quickpick.busy = true;
      this.quickpick.show();
      const remoteSources = await this.provider.getRemoteSources(this.quickpick?.value) || [];
      if (this.isDisposed) {
        return;
      }
      if (remoteSources.length === 0) {
        this.quickpick.items = [{
          label: import_vscode.l10n.t("No remote repositories found."),
          alwaysShow: true
        }];
      } else {
        this.quickpick.items = remoteSources.map((remoteSource) => ({
          label: remoteSource.icon ? `$(${remoteSource.icon}) ${remoteSource.name}` : remoteSource.name,
          description: remoteSource.description || (typeof remoteSource.url === "string" ? remoteSource.url : remoteSource.url[0]),
          detail: remoteSource.detail,
          remoteSource,
          alwaysShow: true
        }));
      }
    } catch (err) {
      this.quickpick.items = [{ label: import_vscode.l10n.t("{0} Error: {1}", "$(error)", err.message), alwaysShow: true }];
      console.error(err);
    } finally {
      if (!this.isDisposed) {
        this.quickpick.busy = false;
      }
    }
  }
  async pick() {
    await this.query();
    if (this.isDisposed) {
      return;
    }
    const result = await getQuickPickResult(this.quickpick);
    return result?.remoteSource;
  }
}
__decorateClass([
  (0, import_decorators.debounce)(300)
], RemoteSourceProviderQuickPick.prototype, "onDidChangeValue", 1);
__decorateClass([
  import_decorators.throttle
], RemoteSourceProviderQuickPick.prototype, "query", 1);
async function getRemoteSourceActions(model, url) {
  const providers = model.getRemoteProviders();
  const remoteSourceActions = [];
  for (const provider of providers) {
    const providerActions = await provider.getRemoteSourceActions?.(url);
    if (providerActions?.length) {
      remoteSourceActions.push(...providerActions);
    }
  }
  return remoteSourceActions;
}
async function pickRemoteSource(model, options = {}) {
  const quickpick = import_vscode.window.createQuickPick();
  quickpick.title = options.title;
  if (options.providerName) {
    const provider = model.getRemoteProviders().filter((provider2) => provider2.name === options.providerName)[0];
    if (provider) {
      return await pickProviderSource(provider, options);
    }
  }
  const remoteProviders = model.getRemoteProviders().map((provider) => ({ label: (provider.icon ? `$(${provider.icon}) ` : "") + (options.providerLabel ? options.providerLabel(provider) : provider.name), alwaysShow: true, provider }));
  const recentSources = [];
  if (options.showRecentSources) {
    for (const { provider } of remoteProviders) {
      const sources = (await provider.getRecentRemoteSources?.() ?? []).map((item) => {
        return {
          ...item,
          label: (item.icon ? `$(${item.icon}) ` : "") + item.name,
          url: typeof item.url === "string" ? item.url : item.url[0]
        };
      });
      recentSources.push(...sources);
    }
  }
  const items = [
    { kind: import_vscode.QuickPickItemKind.Separator, label: import_vscode.l10n.t("remote sources") },
    ...remoteProviders,
    { kind: import_vscode.QuickPickItemKind.Separator, label: import_vscode.l10n.t("recently opened") },
    ...recentSources.sort((a, b) => b.timestamp - a.timestamp)
  ];
  quickpick.placeholder = options.placeholder ?? (remoteProviders.length === 0 ? import_vscode.l10n.t("Provide repository URL") : import_vscode.l10n.t("Provide repository URL or pick a repository source."));
  const updatePicks = (value) => {
    if (value) {
      const label = (typeof options.urlLabel === "string" ? options.urlLabel : options.urlLabel?.(value)) ?? import_vscode.l10n.t("URL");
      quickpick.items = [
        {
          label,
          description: value,
          alwaysShow: true,
          url: value
        },
        ...items
      ];
    } else {
      quickpick.items = items;
    }
  };
  quickpick.onDidChangeValue(updatePicks);
  updatePicks();
  const result = await getQuickPickResult(quickpick);
  if (result) {
    if (result.url) {
      return result.url;
    } else if (result.provider) {
      return await pickProviderSource(result.provider, options);
    }
  }
  return void 0;
}
async function pickProviderSource(provider, options = {}) {
  const quickpick = new RemoteSourceProviderQuickPick(provider);
  const remote = await quickpick.pick();
  quickpick.dispose();
  let url;
  if (remote) {
    if (typeof remote.url === "string") {
      url = remote.url;
    } else if (remote.url.length > 0) {
      url = await import_vscode.window.showQuickPick(remote.url, { ignoreFocusOut: true, placeHolder: import_vscode.l10n.t("Choose a URL to clone from.") });
    }
  }
  if (!url || !options.branch) {
    return url;
  }
  if (!provider.getBranches) {
    return { url };
  }
  const branches = await provider.getBranches(url);
  if (!branches) {
    return { url };
  }
  const branch = await import_vscode.window.showQuickPick(branches, {
    placeHolder: import_vscode.l10n.t("Branch name")
  });
  if (!branch) {
    return { url };
  }
  return { url, branch };
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  getRemoteSourceActions,
  pickRemoteSource
});
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiQzpcXFVzZXJzXFxtYW5haFxcRG93bmxvYWRzXFxQUk9DVFIgUHJvamVjdFxcRGVza3RvcFxccHJvY3RyLWNvZGUtb3NzXFxleHRlbnNpb25zXFxnaXQtYmFzZVxcc3JjXFxyZW1vdGVTb3VyY2UudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIi8qLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXHJcbiAqICBDb3B5cmlnaHQgKGMpIE1pY3Jvc29mdCBDb3Jwb3JhdGlvbi4gQWxsIHJpZ2h0cyByZXNlcnZlZC5cclxuICogIExpY2Vuc2VkIHVuZGVyIHRoZSBNSVQgTGljZW5zZS4gU2VlIExpY2Vuc2UudHh0IGluIHRoZSBwcm9qZWN0IHJvb3QgZm9yIGxpY2Vuc2UgaW5mb3JtYXRpb24uXHJcbiAqLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0qL1xyXG5cclxuaW1wb3J0IHsgUXVpY2tQaWNrSXRlbSwgd2luZG93LCBRdWlja1BpY2ssIFF1aWNrUGlja0l0ZW1LaW5kLCBsMTBuLCBEaXNwb3NhYmxlIH0gZnJvbSAndnNjb2RlJztcclxuaW1wb3J0IHsgUmVtb3RlU291cmNlUHJvdmlkZXIsIFJlbW90ZVNvdXJjZSwgUGlja1JlbW90ZVNvdXJjZU9wdGlvbnMsIFBpY2tSZW1vdGVTb3VyY2VSZXN1bHQsIFJlbW90ZVNvdXJjZUFjdGlvbiB9IGZyb20gJy4vYXBpL2dpdC1iYXNlJztcclxuaW1wb3J0IHsgTW9kZWwgfSBmcm9tICcuL21vZGVsJztcclxuaW1wb3J0IHsgdGhyb3R0bGUsIGRlYm91bmNlIH0gZnJvbSAnLi9kZWNvcmF0b3JzJztcclxuXHJcbmFzeW5jIGZ1bmN0aW9uIGdldFF1aWNrUGlja1Jlc3VsdDxUIGV4dGVuZHMgUXVpY2tQaWNrSXRlbT4ocXVpY2twaWNrOiBRdWlja1BpY2s8VD4pOiBQcm9taXNlPFQgfCB1bmRlZmluZWQ+IHtcclxuXHRjb25zdCBsaXN0ZW5lcnM6IERpc3Bvc2FibGVbXSA9IFtdO1xyXG5cdGNvbnN0IHJlc3VsdCA9IGF3YWl0IG5ldyBQcm9taXNlPFQgfCB1bmRlZmluZWQ+KGMgPT4ge1xyXG5cdFx0bGlzdGVuZXJzLnB1c2goXHJcblx0XHRcdHF1aWNrcGljay5vbkRpZEFjY2VwdCgoKSA9PiBjKHF1aWNrcGljay5zZWxlY3RlZEl0ZW1zWzBdKSksXHJcblx0XHRcdHF1aWNrcGljay5vbkRpZEhpZGUoKCkgPT4gYyh1bmRlZmluZWQpKSxcclxuXHRcdCk7XHJcblx0XHRxdWlja3BpY2suc2hvdygpO1xyXG5cdH0pO1xyXG5cclxuXHRxdWlja3BpY2suaGlkZSgpO1xyXG5cdGxpc3RlbmVycy5mb3JFYWNoKGwgPT4gbC5kaXNwb3NlKCkpO1xyXG5cdHJldHVybiByZXN1bHQ7XHJcbn1cclxuXHJcbmNsYXNzIFJlbW90ZVNvdXJjZVByb3ZpZGVyUXVpY2tQaWNrIGltcGxlbWVudHMgRGlzcG9zYWJsZSB7XHJcblxyXG5cdHByaXZhdGUgZGlzcG9zYWJsZXM6IERpc3Bvc2FibGVbXSA9IFtdO1xyXG5cdHByaXZhdGUgaXNEaXNwb3NlZDogYm9vbGVhbiA9IGZhbHNlO1xyXG5cclxuXHRwcml2YXRlIHF1aWNrcGljazogUXVpY2tQaWNrPFF1aWNrUGlja0l0ZW0gJiB7IHJlbW90ZVNvdXJjZT86IFJlbW90ZVNvdXJjZSB9PiB8IHVuZGVmaW5lZDtcclxuXHJcblx0Y29uc3RydWN0b3IocHJpdmF0ZSBwcm92aWRlcjogUmVtb3RlU291cmNlUHJvdmlkZXIpIHsgfVxyXG5cclxuXHRkaXNwb3NlKCkge1xyXG5cdFx0dGhpcy5kaXNwb3NhYmxlcy5mb3JFYWNoKGQgPT4gZC5kaXNwb3NlKCkpO1xyXG5cdFx0dGhpcy5kaXNwb3NhYmxlcyA9IFtdO1xyXG5cdFx0dGhpcy5xdWlja3BpY2sgPSB1bmRlZmluZWQ7XHJcblx0XHR0aGlzLmlzRGlzcG9zZWQgPSB0cnVlO1xyXG5cdH1cclxuXHJcblx0cHJpdmF0ZSBlbnN1cmVRdWlja1BpY2soKSB7XHJcblx0XHRpZiAoIXRoaXMucXVpY2twaWNrKSB7XHJcblx0XHRcdHRoaXMucXVpY2twaWNrID0gd2luZG93LmNyZWF0ZVF1aWNrUGljaygpO1xyXG5cdFx0XHR0aGlzLmRpc3Bvc2FibGVzLnB1c2godGhpcy5xdWlja3BpY2spO1xyXG5cdFx0XHR0aGlzLnF1aWNrcGljay5pZ25vcmVGb2N1c091dCA9IHRydWU7XHJcblx0XHRcdHRoaXMuZGlzcG9zYWJsZXMucHVzaCh0aGlzLnF1aWNrcGljay5vbkRpZEhpZGUoKCkgPT4gdGhpcy5kaXNwb3NlKCkpKTtcclxuXHRcdFx0aWYgKHRoaXMucHJvdmlkZXIuc3VwcG9ydHNRdWVyeSkge1xyXG5cdFx0XHRcdHRoaXMucXVpY2twaWNrLnBsYWNlaG9sZGVyID0gdGhpcy5wcm92aWRlci5wbGFjZWhvbGRlciA/PyBsMTBuLnQoJ1JlcG9zaXRvcnkgbmFtZSAodHlwZSB0byBzZWFyY2gpJyk7XHJcblx0XHRcdFx0dGhpcy5kaXNwb3NhYmxlcy5wdXNoKHRoaXMucXVpY2twaWNrLm9uRGlkQ2hhbmdlVmFsdWUodGhpcy5vbkRpZENoYW5nZVZhbHVlLCB0aGlzKSk7XHJcblx0XHRcdH0gZWxzZSB7XHJcblx0XHRcdFx0dGhpcy5xdWlja3BpY2sucGxhY2Vob2xkZXIgPSB0aGlzLnByb3ZpZGVyLnBsYWNlaG9sZGVyID8/IGwxMG4udCgnUmVwb3NpdG9yeSBuYW1lJyk7XHJcblx0XHRcdH1cclxuXHRcdH1cclxuXHR9XHJcblxyXG5cdEBkZWJvdW5jZSgzMDApXHJcblx0cHJpdmF0ZSBvbkRpZENoYW5nZVZhbHVlKCk6IHZvaWQge1xyXG5cdFx0dGhpcy5xdWVyeSgpO1xyXG5cdH1cclxuXHJcblx0QHRocm90dGxlXHJcblx0cHJpdmF0ZSBhc3luYyBxdWVyeSgpOiBQcm9taXNlPHZvaWQ+IHtcclxuXHRcdHRyeSB7XHJcblx0XHRcdGlmICh0aGlzLmlzRGlzcG9zZWQpIHtcclxuXHRcdFx0XHRyZXR1cm47XHJcblx0XHRcdH1cclxuXHRcdFx0dGhpcy5lbnN1cmVRdWlja1BpY2soKTtcclxuXHRcdFx0dGhpcy5xdWlja3BpY2shLmJ1c3kgPSB0cnVlO1xyXG5cdFx0XHR0aGlzLnF1aWNrcGljayEuc2hvdygpO1xyXG5cclxuXHRcdFx0Y29uc3QgcmVtb3RlU291cmNlcyA9IGF3YWl0IHRoaXMucHJvdmlkZXIuZ2V0UmVtb3RlU291cmNlcyh0aGlzLnF1aWNrcGljaz8udmFsdWUpIHx8IFtdO1xyXG5cdFx0XHQvLyBUaGUgdXNlciBtYXkgaGF2ZSBjYW5jZWxsZWQgdGhlIHBpY2tlciBpbiB0aGUgbWVhbnRpbWVcclxuXHRcdFx0aWYgKHRoaXMuaXNEaXNwb3NlZCkge1xyXG5cdFx0XHRcdHJldHVybjtcclxuXHRcdFx0fVxyXG5cclxuXHRcdFx0aWYgKHJlbW90ZVNvdXJjZXMubGVuZ3RoID09PSAwKSB7XHJcblx0XHRcdFx0dGhpcy5xdWlja3BpY2shLml0ZW1zID0gW3tcclxuXHRcdFx0XHRcdGxhYmVsOiBsMTBuLnQoJ05vIHJlbW90ZSByZXBvc2l0b3JpZXMgZm91bmQuJyksXHJcblx0XHRcdFx0XHRhbHdheXNTaG93OiB0cnVlXHJcblx0XHRcdFx0fV07XHJcblx0XHRcdH0gZWxzZSB7XHJcblx0XHRcdFx0dGhpcy5xdWlja3BpY2shLml0ZW1zID0gcmVtb3RlU291cmNlcy5tYXAocmVtb3RlU291cmNlID0+ICh7XHJcblx0XHRcdFx0XHRsYWJlbDogcmVtb3RlU291cmNlLmljb24gPyBgJCgke3JlbW90ZVNvdXJjZS5pY29ufSkgJHtyZW1vdGVTb3VyY2UubmFtZX1gIDogcmVtb3RlU291cmNlLm5hbWUsXHJcblx0XHRcdFx0XHRkZXNjcmlwdGlvbjogcmVtb3RlU291cmNlLmRlc2NyaXB0aW9uIHx8ICh0eXBlb2YgcmVtb3RlU291cmNlLnVybCA9PT0gJ3N0cmluZycgPyByZW1vdGVTb3VyY2UudXJsIDogcmVtb3RlU291cmNlLnVybFswXSksXHJcblx0XHRcdFx0XHRkZXRhaWw6IHJlbW90ZVNvdXJjZS5kZXRhaWwsXHJcblx0XHRcdFx0XHRyZW1vdGVTb3VyY2UsXHJcblx0XHRcdFx0XHRhbHdheXNTaG93OiB0cnVlXHJcblx0XHRcdFx0fSkpO1xyXG5cdFx0XHR9XHJcblx0XHR9IGNhdGNoIChlcnIpIHtcclxuXHRcdFx0dGhpcy5xdWlja3BpY2shLml0ZW1zID0gW3sgbGFiZWw6IGwxMG4udCgnezB9IEVycm9yOiB7MX0nLCAnJChlcnJvciknLCBlcnIubWVzc2FnZSksIGFsd2F5c1Nob3c6IHRydWUgfV07XHJcblx0XHRcdGNvbnNvbGUuZXJyb3IoZXJyKTtcclxuXHRcdH0gZmluYWxseSB7XHJcblx0XHRcdGlmICghdGhpcy5pc0Rpc3Bvc2VkKSB7XHJcblx0XHRcdFx0dGhpcy5xdWlja3BpY2shLmJ1c3kgPSBmYWxzZTtcclxuXHRcdFx0fVxyXG5cdFx0fVxyXG5cdH1cclxuXHJcblx0YXN5bmMgcGljaygpOiBQcm9taXNlPFJlbW90ZVNvdXJjZSB8IHVuZGVmaW5lZD4ge1xyXG5cdFx0YXdhaXQgdGhpcy5xdWVyeSgpO1xyXG5cdFx0aWYgKHRoaXMuaXNEaXNwb3NlZCkge1xyXG5cdFx0XHRyZXR1cm47XHJcblx0XHR9XHJcblx0XHRjb25zdCByZXN1bHQgPSBhd2FpdCBnZXRRdWlja1BpY2tSZXN1bHQodGhpcy5xdWlja3BpY2shKTtcclxuXHRcdHJldHVybiByZXN1bHQ/LnJlbW90ZVNvdXJjZTtcclxuXHR9XHJcbn1cclxuXHJcbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBnZXRSZW1vdGVTb3VyY2VBY3Rpb25zKG1vZGVsOiBNb2RlbCwgdXJsOiBzdHJpbmcpOiBQcm9taXNlPFJlbW90ZVNvdXJjZUFjdGlvbltdPiB7XHJcblx0Y29uc3QgcHJvdmlkZXJzID0gbW9kZWwuZ2V0UmVtb3RlUHJvdmlkZXJzKCk7XHJcblxyXG5cdGNvbnN0IHJlbW90ZVNvdXJjZUFjdGlvbnMgPSBbXTtcclxuXHRmb3IgKGNvbnN0IHByb3ZpZGVyIG9mIHByb3ZpZGVycykge1xyXG5cdFx0Y29uc3QgcHJvdmlkZXJBY3Rpb25zID0gYXdhaXQgcHJvdmlkZXIuZ2V0UmVtb3RlU291cmNlQWN0aW9ucz8uKHVybCk7XHJcblx0XHRpZiAocHJvdmlkZXJBY3Rpb25zPy5sZW5ndGgpIHtcclxuXHRcdFx0cmVtb3RlU291cmNlQWN0aW9ucy5wdXNoKC4uLnByb3ZpZGVyQWN0aW9ucyk7XHJcblx0XHR9XHJcblx0fVxyXG5cclxuXHRyZXR1cm4gcmVtb3RlU291cmNlQWN0aW9ucztcclxufVxyXG5cclxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHBpY2tSZW1vdGVTb3VyY2UobW9kZWw6IE1vZGVsLCBvcHRpb25zOiBQaWNrUmVtb3RlU291cmNlT3B0aW9ucyk6IFByb21pc2U8c3RyaW5nIHwgUGlja1JlbW90ZVNvdXJjZVJlc3VsdCB8IHVuZGVmaW5lZD47XHJcbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBwaWNrUmVtb3RlU291cmNlKG1vZGVsOiBNb2RlbCwgb3B0aW9uczogUGlja1JlbW90ZVNvdXJjZU9wdGlvbnMgJiB7IGJyYW5jaD86IGZhbHNlIHwgdW5kZWZpbmVkIH0pOiBQcm9taXNlPHN0cmluZyB8IHVuZGVmaW5lZD47XHJcbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBwaWNrUmVtb3RlU291cmNlKG1vZGVsOiBNb2RlbCwgb3B0aW9uczogUGlja1JlbW90ZVNvdXJjZU9wdGlvbnMgJiB7IGJyYW5jaDogdHJ1ZSB9KTogUHJvbWlzZTxQaWNrUmVtb3RlU291cmNlUmVzdWx0IHwgdW5kZWZpbmVkPjtcclxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHBpY2tSZW1vdGVTb3VyY2UobW9kZWw6IE1vZGVsLCBvcHRpb25zOiBQaWNrUmVtb3RlU291cmNlT3B0aW9ucyA9IHt9KTogUHJvbWlzZTxzdHJpbmcgfCBQaWNrUmVtb3RlU291cmNlUmVzdWx0IHwgdW5kZWZpbmVkPiB7XHJcblx0Y29uc3QgcXVpY2twaWNrID0gd2luZG93LmNyZWF0ZVF1aWNrUGljazwoUXVpY2tQaWNrSXRlbSAmIHsgcHJvdmlkZXI/OiBSZW1vdGVTb3VyY2VQcm92aWRlcjsgdXJsPzogc3RyaW5nIH0pPigpO1xyXG5cdHF1aWNrcGljay50aXRsZSA9IG9wdGlvbnMudGl0bGU7XHJcblxyXG5cdGlmIChvcHRpb25zLnByb3ZpZGVyTmFtZSkge1xyXG5cdFx0Y29uc3QgcHJvdmlkZXIgPSBtb2RlbC5nZXRSZW1vdGVQcm92aWRlcnMoKVxyXG5cdFx0XHQuZmlsdGVyKHByb3ZpZGVyID0+IHByb3ZpZGVyLm5hbWUgPT09IG9wdGlvbnMucHJvdmlkZXJOYW1lKVswXTtcclxuXHJcblx0XHRpZiAocHJvdmlkZXIpIHtcclxuXHRcdFx0cmV0dXJuIGF3YWl0IHBpY2tQcm92aWRlclNvdXJjZShwcm92aWRlciwgb3B0aW9ucyk7XHJcblx0XHR9XHJcblx0fVxyXG5cclxuXHRjb25zdCByZW1vdGVQcm92aWRlcnMgPSBtb2RlbC5nZXRSZW1vdGVQcm92aWRlcnMoKVxyXG5cdFx0Lm1hcChwcm92aWRlciA9PiAoeyBsYWJlbDogKHByb3ZpZGVyLmljb24gPyBgJCgke3Byb3ZpZGVyLmljb259KSBgIDogJycpICsgKG9wdGlvbnMucHJvdmlkZXJMYWJlbCA/IG9wdGlvbnMucHJvdmlkZXJMYWJlbChwcm92aWRlcikgOiBwcm92aWRlci5uYW1lKSwgYWx3YXlzU2hvdzogdHJ1ZSwgcHJvdmlkZXIgfSkpO1xyXG5cclxuXHRjb25zdCByZWNlbnRTb3VyY2VzOiAoUXVpY2tQaWNrSXRlbSAmIHsgdXJsPzogc3RyaW5nOyB0aW1lc3RhbXA6IG51bWJlciB9KVtdID0gW107XHJcblx0aWYgKG9wdGlvbnMuc2hvd1JlY2VudFNvdXJjZXMpIHtcclxuXHRcdGZvciAoY29uc3QgeyBwcm92aWRlciB9IG9mIHJlbW90ZVByb3ZpZGVycykge1xyXG5cdFx0XHRjb25zdCBzb3VyY2VzID0gKGF3YWl0IHByb3ZpZGVyLmdldFJlY2VudFJlbW90ZVNvdXJjZXM/LigpID8/IFtdKS5tYXAoKGl0ZW0pID0+IHtcclxuXHRcdFx0XHRyZXR1cm4ge1xyXG5cdFx0XHRcdFx0Li4uaXRlbSxcclxuXHRcdFx0XHRcdGxhYmVsOiAoaXRlbS5pY29uID8gYCQoJHtpdGVtLmljb259KSBgIDogJycpICsgaXRlbS5uYW1lLFxyXG5cdFx0XHRcdFx0dXJsOiB0eXBlb2YgaXRlbS51cmwgPT09ICdzdHJpbmcnID8gaXRlbS51cmwgOiBpdGVtLnVybFswXSxcclxuXHRcdFx0XHR9O1xyXG5cdFx0XHR9KTtcclxuXHRcdFx0cmVjZW50U291cmNlcy5wdXNoKC4uLnNvdXJjZXMpO1xyXG5cdFx0fVxyXG5cdH1cclxuXHJcblx0Y29uc3QgaXRlbXMgPSBbXHJcblx0XHR7IGtpbmQ6IFF1aWNrUGlja0l0ZW1LaW5kLlNlcGFyYXRvciwgbGFiZWw6IGwxMG4udCgncmVtb3RlIHNvdXJjZXMnKSB9LFxyXG5cdFx0Li4ucmVtb3RlUHJvdmlkZXJzLFxyXG5cdFx0eyBraW5kOiBRdWlja1BpY2tJdGVtS2luZC5TZXBhcmF0b3IsIGxhYmVsOiBsMTBuLnQoJ3JlY2VudGx5IG9wZW5lZCcpIH0sXHJcblx0XHQuLi5yZWNlbnRTb3VyY2VzLnNvcnQoKGEsIGIpID0+IGIudGltZXN0YW1wIC0gYS50aW1lc3RhbXApXHJcblx0XTtcclxuXHJcblx0cXVpY2twaWNrLnBsYWNlaG9sZGVyID0gb3B0aW9ucy5wbGFjZWhvbGRlciA/PyAocmVtb3RlUHJvdmlkZXJzLmxlbmd0aCA9PT0gMFxyXG5cdFx0PyBsMTBuLnQoJ1Byb3ZpZGUgcmVwb3NpdG9yeSBVUkwnKVxyXG5cdFx0OiBsMTBuLnQoJ1Byb3ZpZGUgcmVwb3NpdG9yeSBVUkwgb3IgcGljayBhIHJlcG9zaXRvcnkgc291cmNlLicpKTtcclxuXHJcblx0Y29uc3QgdXBkYXRlUGlja3MgPSAodmFsdWU/OiBzdHJpbmcpID0+IHtcclxuXHRcdGlmICh2YWx1ZSkge1xyXG5cdFx0XHRjb25zdCBsYWJlbCA9ICh0eXBlb2Ygb3B0aW9ucy51cmxMYWJlbCA9PT0gJ3N0cmluZycgPyBvcHRpb25zLnVybExhYmVsIDogb3B0aW9ucy51cmxMYWJlbD8uKHZhbHVlKSkgPz8gbDEwbi50KCdVUkwnKTtcclxuXHRcdFx0cXVpY2twaWNrLml0ZW1zID0gW3tcclxuXHRcdFx0XHRsYWJlbDogbGFiZWwsXHJcblx0XHRcdFx0ZGVzY3JpcHRpb246IHZhbHVlLFxyXG5cdFx0XHRcdGFsd2F5c1Nob3c6IHRydWUsXHJcblx0XHRcdFx0dXJsOiB2YWx1ZVxyXG5cdFx0XHR9LFxyXG5cdFx0XHQuLi5pdGVtc1xyXG5cdFx0XHRdO1xyXG5cdFx0fSBlbHNlIHtcclxuXHRcdFx0cXVpY2twaWNrLml0ZW1zID0gaXRlbXM7XHJcblx0XHR9XHJcblx0fTtcclxuXHJcblx0cXVpY2twaWNrLm9uRGlkQ2hhbmdlVmFsdWUodXBkYXRlUGlja3MpO1xyXG5cdHVwZGF0ZVBpY2tzKCk7XHJcblxyXG5cdGNvbnN0IHJlc3VsdCA9IGF3YWl0IGdldFF1aWNrUGlja1Jlc3VsdChxdWlja3BpY2spO1xyXG5cclxuXHRpZiAocmVzdWx0KSB7XHJcblx0XHRpZiAocmVzdWx0LnVybCkge1xyXG5cdFx0XHRyZXR1cm4gcmVzdWx0LnVybDtcclxuXHRcdH0gZWxzZSBpZiAocmVzdWx0LnByb3ZpZGVyKSB7XHJcblx0XHRcdHJldHVybiBhd2FpdCBwaWNrUHJvdmlkZXJTb3VyY2UocmVzdWx0LnByb3ZpZGVyLCBvcHRpb25zKTtcclxuXHRcdH1cclxuXHR9XHJcblxyXG5cdHJldHVybiB1bmRlZmluZWQ7XHJcbn1cclxuXHJcbmFzeW5jIGZ1bmN0aW9uIHBpY2tQcm92aWRlclNvdXJjZShwcm92aWRlcjogUmVtb3RlU291cmNlUHJvdmlkZXIsIG9wdGlvbnM6IFBpY2tSZW1vdGVTb3VyY2VPcHRpb25zID0ge30pOiBQcm9taXNlPHN0cmluZyB8IFBpY2tSZW1vdGVTb3VyY2VSZXN1bHQgfCB1bmRlZmluZWQ+IHtcclxuXHRjb25zdCBxdWlja3BpY2sgPSBuZXcgUmVtb3RlU291cmNlUHJvdmlkZXJRdWlja1BpY2socHJvdmlkZXIpO1xyXG5cdGNvbnN0IHJlbW90ZSA9IGF3YWl0IHF1aWNrcGljay5waWNrKCk7XHJcblx0cXVpY2twaWNrLmRpc3Bvc2UoKTtcclxuXHJcblx0bGV0IHVybDogc3RyaW5nIHwgdW5kZWZpbmVkO1xyXG5cclxuXHRpZiAocmVtb3RlKSB7XHJcblx0XHRpZiAodHlwZW9mIHJlbW90ZS51cmwgPT09ICdzdHJpbmcnKSB7XHJcblx0XHRcdHVybCA9IHJlbW90ZS51cmw7XHJcblx0XHR9IGVsc2UgaWYgKHJlbW90ZS51cmwubGVuZ3RoID4gMCkge1xyXG5cdFx0XHR1cmwgPSBhd2FpdCB3aW5kb3cuc2hvd1F1aWNrUGljayhyZW1vdGUudXJsLCB7IGlnbm9yZUZvY3VzT3V0OiB0cnVlLCBwbGFjZUhvbGRlcjogbDEwbi50KCdDaG9vc2UgYSBVUkwgdG8gY2xvbmUgZnJvbS4nKSB9KTtcclxuXHRcdH1cclxuXHR9XHJcblxyXG5cdGlmICghdXJsIHx8ICFvcHRpb25zLmJyYW5jaCkge1xyXG5cdFx0cmV0dXJuIHVybDtcclxuXHR9XHJcblxyXG5cdGlmICghcHJvdmlkZXIuZ2V0QnJhbmNoZXMpIHtcclxuXHRcdHJldHVybiB7IHVybCB9O1xyXG5cdH1cclxuXHJcblx0Y29uc3QgYnJhbmNoZXMgPSBhd2FpdCBwcm92aWRlci5nZXRCcmFuY2hlcyh1cmwpO1xyXG5cclxuXHRpZiAoIWJyYW5jaGVzKSB7XHJcblx0XHRyZXR1cm4geyB1cmwgfTtcclxuXHR9XHJcblxyXG5cdGNvbnN0IGJyYW5jaCA9IGF3YWl0IHdpbmRvdy5zaG93UXVpY2tQaWNrKGJyYW5jaGVzLCB7XHJcblx0XHRwbGFjZUhvbGRlcjogbDEwbi50KCdCcmFuY2ggbmFtZScpXHJcblx0fSk7XHJcblxyXG5cdGlmICghYnJhbmNoKSB7XHJcblx0XHRyZXR1cm4geyB1cmwgfTtcclxuXHR9XHJcblxyXG5cdHJldHVybiB7IHVybCwgYnJhbmNoIH07XHJcbn1cclxuIl0sCiAgIm1hcHBpbmdzIjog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QUEsVUFDbEI7QUFBQSxVQUNBLGFBQWE7QUFBQSxVQUNiLFlBQVk7QUFBQSxVQUNaLEtBQUs7QUFBQSxRQUNOO0FBQUEsUUFDQSxHQUFHO0FBQUEsTUFDSDtBQUFBLElBQ0QsT0FBTztBQUNOLGdCQUFVLFFBQVE7QUFBQSxJQUNuQjtBQUFBLEVBQ0Q7QUFFQSxZQUFVLGlCQUFpQixXQUFXO0FBQ3RDLGNBQVk7QUFFWixRQUFNLFNBQVMsTUFBTSxtQkFBbUIsU0FBUztBQUVqRCxNQUFJLFFBQVE7QUFDWCxRQUFJLE9BQU8sS0FBSztBQUNmLGFBQU8sT0FBTztBQUFBLElBQ2YsV0FBVyxPQUFPLFVBQVU7QUFDM0IsYUFBTyxNQUFNLG1CQUFtQixPQUFPLFVBQVUsT0FBTztBQUFBLElBQ3pEO0FBQUEsRUFDRDtBQUVBLFNBQU87QUFDUjtBQUVBLGVBQWUsbUJBQW1CLFVBQWdDLFVBQW1DLENBQUMsR0FBeUQ7QUFDOUosUUFBTSxZQUFZLElBQUksOEJBQThCLFFBQVE7QUFDNUQsUUFBTSxTQUFTLE1BQU0sVUFBVSxLQUFLO0FBQ3BDLFlBQVUsUUFBUTtBQUVsQixNQUFJO0FBRUosTUFBSSxRQUFRO0FBQ1gsUUFBSSxPQUFPLE9BQU8sUUFBUSxVQUFVO0FBQ25DLFlBQU0sT0FBTztBQUFBLElBQ2QsV0FBVyxPQUFPLElBQUksU0FBUyxHQUFHO0FBQ2pDLFlBQU0sTUFBTSxxQkFBTyxjQUFjLE9BQU8sS0FBSyxFQUFFLGdCQUFnQixNQUFNLGFBQWEsbUJBQUssRUFBRSw2QkFBNkIsRUFBRSxDQUFDO0FBQUEsSUFDMUg7QUFBQSxFQUNEO0FBRUEsTUFBSSxDQUFDLE9BQU8sQ0FBQyxRQUFRLFFBQVE7QUFDNUIsV0FBTztBQUFBLEVBQ1I7QUFFQSxNQUFJLENBQUMsU0FBUyxhQUFhO0FBQzFCLFdBQU8sRUFBRSxJQUFJO0FBQUEsRUFDZDtBQUVBLFFBQU0sV0FBVyxNQUFNLFNBQVMsWUFBWSxHQUFHO0FBRS9DLE1BQUksQ0FBQyxVQUFVO0FBQ2QsV0FBTyxFQUFFLElBQUk7QUFBQSxFQUNkO0FBRUEsUUFBTSxTQUFTLE1BQU0scUJBQU8sY0FBYyxVQUFVO0FBQUEsSUFDbkQsYUFBYSxtQkFBSyxFQUFFLGFBQWE7QUFBQSxFQUNsQyxDQUFDO0FBRUQsTUFBSSxDQUFDLFFBQVE7QUFDWixXQUFPLEVBQUUsSUFBSTtBQUFBLEVBQ2Q7QUFFQSxTQUFPLEVBQUUsS0FBSyxPQUFPO0FBQ3RCOyIsCiAgIm5hbWVzIjogWyJwcm92aWRlciJdCn0K
