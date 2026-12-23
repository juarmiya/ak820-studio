import HID from 'node-hid';
import {
  ConnectionType,
  CustomLedKey,
  DeviceInfo,
  GameModeState,
  KeyBindingEntry,
  LedEffectState,
  MacroAction,
  MacroDef,
  SystemMetrics,
  TftUploadPayload,
} from '../../shared/types';

const AJAZZ_VID = 0x0c45;
const DONGLE_PID = 0xfefe;
const SUPPORTED_USB_PIDS = new Set([0x800a, 0x8009, 0x880d, 0x8006]);
const CONFIG_USAGE_PAGE = 0xff60;
const USB_TFT_USAGE_PAGE = 0xff67;

const CMD = {
  GET_DEVICE_INFO: 16,
  GET_GAME_MODE: 17,
  GET_KEY: 18,
  GET_LED_EFFECT: 19,
  GET_CUSTOM_LED_DATA: 20,
  GET_MACRO: 21,
  GET_FN_KEY: 22,
  SET_GAME_MODE: 33,
  SET_KEY: 34,
  SET_LED_EFFECT: 35,
  SET_CUSTOM_LED_DATA: 36,
  SET_MACRO: 37,
  SET_FN_KEY: 38,
  GET_LED_DATA: 50,
  SET_TEMPORARY_COMMAND_DATA: 52,
  SET_MUSIC_DATA: 53,
  SET_LED_USER_ANIMATION: 65,
  SET_TFT_USER_ANIMATION: 80,
  SET_TFT_BUILT_IN_INDEX: 81,
  SET_TFT_SCREEN_PAGE: 82,
} as const;

function formatVersion(raw: number): string {
  const digits = [(raw >> 12) & 0xf, (raw >> 8) & 0xf, (raw >> 4) & 0xf, raw & 0xf];
  const major = digits.slice(0, 2).join('').replace(/^0+(?=\d)/, '');
  const minor = digits.slice(2).join('');
  return `${major}.${minor}`;
}

function buildTftDelayHeader(delays: number[]): Uint8Array {
  const count = Math.min(delays.length, 250);
  const header = new Uint8Array(256).fill(255);
  header[0] = count;
  for (let i = 0; i < count - 1; i++) {
    header[i + 1] = Math.max(1, Math.min(Math.round(delays[i] * 5), 255));
  }
  header[count] = 0;
  return header;
}

export class Ak820Driver {
  private device: HID.HID | null = null;
  private tftDevice: HID.HID | null = null;
  private connectionType: ConnectionType = 'DISCONNECTED';
  private hidPath = '';
  private reportLength = 32;
  private queue: Promise<unknown> = Promise.resolve();
  private lastInfo: DeviceInfo = this.emptyInfo();
  private rawGameModeBytes: Uint8Array | null = null;

  private emptyInfo(sleeping = false): DeviceInfo {
    return {
      connected: false,
      sleeping,
      connectionType: sleeping ? '2.4G' : 'DISCONNECTED',
      vid: 0,
      pid: 0,
      deviceVid: 0,
      devicePid: 0,
      version: '--',
      workMode: 0,
      batteryLevel: 0,
      chargeStatus: 0,
      currentProfile: 0,
      tftMaxFrames: 142,
      tftColorByteOrder: 0,
      frameVersion: 0,
      lightingVersion: 0,
      productName: 'Ajazz AK820 Pro',
      hidPath: '',
    };
  }

  private enqueue<T>(task: () => Promise<T>): Promise<T> {
    const next = this.queue.then(task, task);
    this.queue = next.then(
      () => undefined,
      () => undefined,
    );
    return next;
  }

  private closeHandles(): void {
    try {
      this.device?.close();
    } catch {
      // ignore
    }
    try {
      this.tftDevice?.close();
    } catch {
      // ignore
    }
    this.device = null;
    this.tftDevice = null;
    this.connectionType = 'DISCONNECTED';
    this.hidPath = '';
  }

  public dispose(): void {
    this.closeHandles();
  }

  private findCandidate(): {
    path: string;
    connectionType: ConnectionType;
    vid: number;
    pid: number;
    productName: string;
    tftPath?: string;
  } | null {
    const all = HID.devices();
    // Prefer USB wired if plugged in, otherwise 2.4G dongle
    const usbMatch = all.find(
      (d) =>
        d.vendorId === AJAZZ_VID &&
        d.productId !== DONGLE_PID &&
        (SUPPORTED_USB_PIDS.has(d.productId) || d.usagePage === CONFIG_USAGE_PAGE) &&
        d.usagePage === CONFIG_USAGE_PAGE &&
        Boolean(d.path),
    );
    if (usbMatch && usbMatch.path) {
      const usbTft = all.find(
        (d) =>
          d.vendorId === AJAZZ_VID &&
          d.productId === usbMatch.productId &&
          d.usagePage === USB_TFT_USAGE_PAGE &&
          Boolean(d.path),
      );
      return {
        path: usbMatch.path,
        connectionType: 'USB',
        vid: usbMatch.vendorId,
        pid: usbMatch.productId,
        productName: usbMatch.product || 'Ajazz AK820 Pro (USB)',
        tftPath: usbTft?.path,
      };
    }

    const dongleMatch = all.find(
      (d) =>
        d.vendorId === AJAZZ_VID &&
        d.productId === DONGLE_PID &&
        d.usagePage === CONFIG_USAGE_PAGE &&
        Boolean(d.path),
    );
    if (dongleMatch && dongleMatch.path) {
      return {
        path: dongleMatch.path,
        connectionType: '2.4G',
        vid: dongleMatch.vendorId,
        pid: dongleMatch.productId,
        productName: 'Ajazz AK820 Pro (2.4GHz)',
      };
    }

    return null;
  }

  private ensureConnected(): boolean {
    if (this.device) return true;
    const cand = this.findCandidate();
    if (!cand) {
      this.lastInfo = this.emptyInfo();
      return false;
    }
    try {
      this.device = new HID.HID(cand.path);
      this.connectionType = cand.connectionType;
      this.hidPath = cand.path;
      this.reportLength = 32;
      if (cand.tftPath) {
        try {
          this.tftDevice = new HID.HID(cand.tftPath);
        } catch {
          this.tftDevice = null;
        }
      }
      this.lastInfo = {
        ...this.lastInfo,
        connected: true,
        connectionType: cand.connectionType,
        vid: cand.vid,
        pid: cand.pid,
        productName: cand.productName,
        hidPath: cand.path,
      };
      return true;
    } catch (err) {
      console.error('[AK820] Failed to open HID handle:', err);
      this.closeHandles();
      this.lastInfo = this.emptyInfo();
      return false;
    }
  }

  private drainInput(handle: HID.HID): void {
    try {
      for (let i = 0; i < 6; i++) {
        const d = handle.readTimeout(1);
        if (!d || d.length === 0) break;
      }
    } catch {
      // ignore
    }
  }

  private normalizeReply(raw: number[]): Uint8Array | null {
    if (!raw || raw.length < 8) return null;
    if (raw[0] === 0x55) return Uint8Array.from(raw);
    if (raw[0] === 0x00 && raw[1] === 0x55) return Uint8Array.from(raw.slice(1));
    return null;
  }

  private transferPackets(options: {
    handle?: HID.HID;
    reportLen?: number;
    cmd: number;
    contentSize: number;
    data?: Uint8Array;
    addrStart?: number;
    customHeader?: Uint8Array;
    responseCmd?: number;
    timeoutMs?: number;
    maxRetries?: number;
    skipResponse?: boolean;
  }): Uint8Array[] {
    const handle = options.handle ?? this.device;
    if (!handle) throw new Error('Dispositivo no conectado');

    const reportLen = options.reportLen ?? this.reportLength;
    const headerLen = 8;
    const chunkCap = reportLen - headerLen;
    const totalPackets = Math.max(1, Math.ceil(options.contentSize / chunkCap));
    const timeoutMs = options.timeoutMs ?? 1200;
    const maxRetries = options.maxRetries ?? 2;
    const expectedCmd = options.responseCmd ?? options.cmd;
    const addrStart = options.addrStart ?? 0;

    const replies: Uint8Array[] = [];

    for (let pktIdx = 0; pktIdx < totalPackets; pktIdx++) {
      const addr = addrStart + pktIdx * chunkCap;
      const remaining = options.contentSize - pktIdx * chunkCap;
      const isLast = pktIdx === totalPackets - 1;
      const plen = isLast ? Math.max(0, remaining) : chunkCap;

      const out = new Uint8Array(reportLen + 1).fill(0);
      out[0] = 0x00; // HID report ID

      if (options.customHeader) {
        out.set(options.customHeader, 1);
      } else {
        out[1] = 0xaa;
        out[2] = options.cmd;
        out[3] = plen & 0xff;
        out[4] = addr & 0xff;
        out[5] = (addr >> 8) & 0xff;
        out[6] = 0;
        out[7] = isLast ? 1 : 0;
        out[8] = 0;
      }

      if (options.data) {
        const start = pktIdx * chunkCap;
        const end = Math.min(start + plen, options.data.length);
        if (end > start) {
          out.set(options.data.subarray(start, end), 1 + headerLen);
        }
      }

      if (options.skipResponse) {
        handle.write(Array.from(out));
        continue;
      }

      let matched: Uint8Array | null = null;
      for (let attempt = 0; attempt <= maxRetries && !matched; attempt++) {
        this.drainInput(handle);
        handle.write(Array.from(out));

        const deadline = Date.now() + timeoutMs;
        while (Date.now() < deadline) {
          const left = Math.max(20, deadline - Date.now());
          const raw = handle.readTimeout(Math.min(left, 250));
          if (!raw || raw.length === 0) continue;
          const rep = this.normalizeReply(raw);
          if (rep && (rep[1] === expectedCmd || rep[1] === options.cmd)) {
            matched = rep;
            break;
          }
        }
      }

      if (!matched) {
        throw new Error(`Timeout esperando respuesta del comando 0x${options.cmd.toString(16)}`);
      }
      replies.push(matched);
    }

    return replies;
  }

  public async connectAndReadInfo(): Promise<DeviceInfo> {
    return this.enqueue(async () => {
      if (!this.ensureConnected()) {
        return this.emptyInfo();
      }
      try {
        const replies = this.transferPackets({
          cmd: CMD.GET_DEVICE_INFO,
          contentSize: 48,
          timeoutMs: 1500,
          maxRetries: 2,
        });
        const merged = new Uint8Array(replies.length * 24);
        replies.forEach((r, idx) => merged.set(r.subarray(8, 32), idx * 24));
        const d = merged.subarray(0, 48);

        const devVid = d[4] | (d[5] << 8);
        const devPid = d[6] | (d[7] << 8);
        const verRaw = d[8] | (d[9] << 8);

        this.lastInfo = {
          ...this.lastInfo,
          connected: true,
          connectionType: this.connectionType,
          deviceVid: devVid,
          devicePid: devPid,
          version: formatVersion(verRaw),
          workMode: d[16],
          batteryLevel: Math.min(100, d[17]),
          chargeStatus: d[18],
          currentProfile: d[19],
          tftMaxFrames: d[22] | (d[23] << 8) || 142,
          frameVersion: d[30],
          lightingVersion: d[31],
          tftColorByteOrder: d[35] ?? 0,
        };
        return { ...this.lastInfo };
      } catch (err) {
        const was24G = this.connectionType === '2.4G';
        console.warn('[AK820] Read info failed, resetting handle:', err);
        this.closeHandles();
        this.lastInfo = this.emptyInfo(was24G);
        return { ...this.lastInfo };
      }
    });
  }

  public async reconnect(): Promise<DeviceInfo> {
    return this.enqueue(async () => {
      this.closeHandles();
      return this.emptyInfo();
    }).then(() => this.connectAndReadInfo());
  }

  public getCachedInfo(): DeviceInfo {
    return { ...this.lastInfo };
  }

  public async getLedEffect(): Promise<LedEffectState | null> {
    return this.enqueue(async () => {
      if (!this.ensureConnected()) return null;
      try {
        const replies = this.transferPackets({
          cmd: CMD.GET_LED_EFFECT,
          contentSize: 16,
          timeoutMs: 1500,
        });
        const r = replies[0].subarray(8, 24);
        return {
          mode: r[0],
          red: r[1],
          green: r[2],
          blue: r[3],
          secondaryRed: r[5],
          secondaryGreen: r[6],
          secondaryBlue: r[7],
          colorMode: r[8],
          // Firmware returns 0..5 on GET and subtracts 1 on SET (expects 1..6)
          brightness: r[0] === 0 ? 0 : Math.min(6, (r[9] ?? 4) + 1),
          speed: Math.min(6, Math.max(1, (r[10] ?? 2) + 1)),
          direction: r[11],
          effectModeType: r[12],
        };
      } catch (err) {
        console.error('[AK820] getLedEffect error:', err);
        return null;
      }
    });
  }

  public async setLedEffect(effect: LedEffectState): Promise<boolean> {
    return this.enqueue(async () => {
      if (!this.ensureConnected()) return false;
      try {
        const data = new Uint8Array(16).fill(0);
        const isOff = effect.brightness <= 0;
        data[0] = isOff ? 0 : effect.mode & 0xff;
        data[1] = effect.red & 0xff;
        data[2] = effect.green & 0xff;
        data[3] = effect.blue & 0xff;
        data[4] = 255;
        data[5] = effect.secondaryRed & 0xff;
        data[6] = effect.secondaryGreen & 0xff;
        data[7] = effect.secondaryBlue & 0xff;
        data[8] = effect.colorMode & 0xff;
        // Firmware expects 1..6 (internally subtracts 1 -> 0..5)
        data[9] = Math.max(1, Math.min(6, effect.brightness || 6)) & 0xff;
        data[10] = Math.max(1, Math.min(6, effect.speed || 3)) & 0xff;
        data[11] = effect.direction & 0xff;
        data[12] = effect.effectModeType & 0xff;
        data[14] = 0xaa;
        data[15] = 0x55;

        this.transferPackets({
          cmd: CMD.SET_LED_EFFECT,
          contentSize: 16,
          data,
          timeoutMs: 1500,
        });
        return true;
      } catch (err) {
        console.error('[AK820] setLedEffect error:', err);
        return false;
      }
    });
  }

  public async getCustomLedData(): Promise<CustomLedKey[] | null> {
    return this.enqueue(async () => {
      if (!this.ensureConnected()) return null;
      try {
        const replies = this.transferPackets({
          cmd: CMD.GET_CUSTOM_LED_DATA,
          contentSize: 512,
          timeoutMs: 2000,
        });
        const buf = new Uint8Array(replies.length * 24);
        replies.forEach((rep, idx) => buf.set(rep.subarray(8, 32), idx * 24));
        const list: CustomLedKey[] = [];
        for (let i = 0; i < 128; i++) {
          const off = i * 4;
          list.push({
            ledId: i,
            red: buf[off + 1] ?? 0,
            green: buf[off + 2] ?? 0,
            blue: buf[off + 3] ?? 0,
          });
        }
        return list;
      } catch (err) {
        console.error('[AK820] getCustomLedData error:', err);
        return null;
      }
    });
  }

  public async setCustomLedData(leds: CustomLedKey[]): Promise<boolean> {
    return this.enqueue(async () => {
      if (!this.ensureConnected()) return false;
      try {
        const buf = new Uint8Array(512).fill(0);
        for (let i = 0; i < 128; i++) {
          buf[i * 4] = i;
        }
        for (const k of leds) {
          if (k.ledId >= 0 && k.ledId < 128) {
            const off = k.ledId * 4;
            buf[off] = k.ledId;
            buf[off + 1] = k.red & 0xff;
            buf[off + 2] = k.green & 0xff;
            buf[off + 3] = k.blue & 0xff;
          }
        }
        this.transferPackets({
          cmd: CMD.SET_CUSTOM_LED_DATA,
          contentSize: 512,
          data: buf,
          timeoutMs: 2000,
        });
        return true;
      } catch (err) {
        console.error('[AK820] setCustomLedData error:', err);
        return false;
      }
    });
  }

  /**
   * Streams a 128-LED frame directly to volatile RAM (no flash wear) using CMD 50 (GET_LED_DATA).
   * Sends exact 512-byte [ledId, R, G, B] table over both 2.4GHz and USB so colors & key positions
   * match 100% (unlike CMD 53 which is Music V1 equalizer bars on AK820 Pro firmware v1.16).
   */
  public async streamLiveFrame(leds: CustomLedKey[]): Promise<boolean> {
    return this.enqueue(async () => {
      if (!this.ensureConnected() || !this.device) return false;
      try {
        const buf = new Uint8Array(512).fill(0);
        for (let i = 0; i < 128; i++) {
          buf[i * 4] = i;
        }
        for (const k of leds) {
          if (k.ledId >= 0 && k.ledId < 128) {
            const off = k.ledId * 4;
            buf[off] = k.ledId;
            buf[off + 1] = k.red & 0xff;
            buf[off + 2] = k.green & 0xff;
            buf[off + 3] = k.blue & 0xff;
          }
        }

        this.drainInput(this.device);
        const chunkCap = this.reportLength - 8; // 24 bytes
        const totalChunks = Math.ceil(512 / chunkCap); // 22 packets

        for (let pktIdx = 0; pktIdx < totalChunks; pktIdx++) {
          const addr = pktIdx * chunkCap;
          const rem = 512 - addr;
          const isLast = pktIdx === totalChunks - 1;
          const plen = isLast ? rem : chunkCap;

          const out = new Uint8Array(this.reportLength + 1).fill(0);
          out[0] = 0x00;
          out[1] = 0xaa;
          out[2] = CMD.GET_LED_DATA;
          out[3] = plen & 0xff;
          out[4] = addr & 0xff;
          out[5] = (addr >> 8) & 0xff;
          out[6] = 0;
          out[7] = isLast ? 1 : 0;
          out[8] = 0;
          out.set(buf.subarray(addr, addr + plen), 9);

          this.device.write(Array.from(out));
          try {
            this.device.readTimeout(25);
          } catch {
            // ignore
          }
        }
        return true;
      } catch (err) {
        console.error('[AK820] streamLiveFrame error:', err);
        return false;
      }
    });
  }

  public async getGameMode(): Promise<GameModeState | null> {
    return this.enqueue(async () => {
      if (!this.ensureConnected()) return null;
      try {
        const replies = this.transferPackets({
          cmd: CMD.GET_GAME_MODE,
          contentSize: 56,
          timeoutMs: 1500,
        });
        const merged = new Uint8Array(replies.length * 24);
        replies.forEach((rep, idx) => merged.set(rep.subarray(8, 32), idx * 24));
        const r = merged.subarray(0, 56);
        this.rawGameModeBytes = new Uint8Array(r);

        return {
          isDisableWinKey: Boolean(r[1] & 1),
          isDisableAltTab: Boolean((r[1] >> 1) & 1),
          isDisableAltF4: Boolean((r[1] >> 2) & 1),
          fnSwitch: r[2],
          sleepTime: r[3],
          keyDelay: r[4],
          reportRate: r[5],
          systemMode: r[6],
          tftDisplayTime: r[7],
          nkroSwitch: r[17],
          powerMode: r[20],
        };
      } catch (err) {
        console.error('[AK820] getGameMode error:', err);
        return null;
      }
    });
  }

  public async setGameMode(state: GameModeState): Promise<boolean> {
    return this.enqueue(async () => {
      if (!this.ensureConnected()) return false;
      try {
        const data = this.rawGameModeBytes
          ? new Uint8Array(this.rawGameModeBytes)
          : new Uint8Array(56).fill(0);
        data[1] =
          (state.isDisableWinKey ? 1 : 0) |
          (state.isDisableAltTab ? 2 : 0) |
          (state.isDisableAltF4 ? 4 : 0);
        data[2] = state.fnSwitch & 0xff;
        data[3] = state.sleepTime & 0xff;
        data[4] = state.keyDelay & 0xff;
        data[5] = state.reportRate & 0xff;
        data[6] = state.systemMode & 0xff;
        data[7] = state.tftDisplayTime & 0xff;
        data[17] = state.nkroSwitch & 0xff;
        data[20] = state.powerMode & 0xff;

        this.transferPackets({
          cmd: CMD.SET_GAME_MODE,
          contentSize: 56,
          data,
          timeoutMs: 1500,
        });
        this.rawGameModeBytes = data;
        return true;
      } catch (err) {
        console.error('[AK820] setGameMode error:', err);
        return false;
      }
    });
  }

  public async syncTftClock(): Promise<boolean> {
    return this.enqueue(async () => {
      if (!this.ensureConnected()) return false;
      try {
        const now = new Date();
        const weekday = now.getDay(); // 0 (Sun) - 6 (Sat)
        const data = new Uint8Array(10).fill(0);
        data[0] = 90;
        data[1] = 1;
        data[2] = 90;
        data[3] = now.getFullYear() % 100;
        data[4] = now.getMonth() + 1;
        data[5] = now.getDate();
        data[6] = now.getHours();
        data[7] = now.getMinutes();
        data[8] = now.getSeconds();
        data[9] = weekday;

        this.transferPackets({
          cmd: CMD.SET_TEMPORARY_COMMAND_DATA,
          contentSize: 24,
          data,
          timeoutMs: 1500,
        });
        return true;
      } catch (err) {
        console.error('[AK820] syncTftClock error:', err);
        return false;
      }
    });
  }

  public async setTftScreenPage(page: number): Promise<boolean> {
    return this.enqueue(async () => {
      if (!this.ensureConnected()) return false;
      try {
        const data = new Uint8Array([page & 0xff]);
        this.transferPackets({
          cmd: CMD.SET_TFT_SCREEN_PAGE,
          contentSize: 1,
          data,
          timeoutMs: 2000,
        });
        return true;
      } catch (err) {
        console.error('[AK820] setTftScreenPage error:', err);
        return false;
      }
    });
  }

  public async setTftBuiltInIndex(index: number): Promise<boolean> {
    return this.enqueue(async () => {
      if (!this.ensureConnected()) return false;
      try {
        const data = new Uint8Array([index & 0xff]);
        const target = this.connectionType === 'USB' && this.tftDevice ? this.tftDevice : this.device!;
        this.transferPackets({
          handle: target,
          reportLen: target === this.tftDevice ? 4096 : this.reportLength,
          cmd: CMD.SET_TFT_BUILT_IN_INDEX,
          contentSize: 1,
          data,
          timeoutMs: 500,
          maxRetries: 0,
        });
        return true;
      } catch (err) {
        console.error('[AK820] setTftBuiltInIndex error:', err);
        return false;
      }
    });
  }

  public async sendTftSystemInfo(metrics: SystemMetrics): Promise<boolean> {
    return this.enqueue(async () => {
      if (!this.ensureConnected()) return false;
      try {
        const data = new Uint8Array(24).fill(0);
        data[6] = 90;
        data[12] = Math.max(0, Math.min(100, Math.round(metrics.cpuUsage)));
        data[13] = Math.max(-127, Math.min(127, Math.round(metrics.cpuTemp))) & 0xff;
        data[14] = Math.max(0, Math.min(100, Math.round(metrics.gpuUsage)));
        data[15] = Math.max(-127, Math.min(127, Math.round(metrics.gpuTemp))) & 0xff;

        this.transferPackets({
          cmd: CMD.SET_TEMPORARY_COMMAND_DATA,
          contentSize: 24,
          data,
          timeoutMs: 800,
          maxRetries: 0,
        });
        return true;
      } catch (err) {
        console.error('[AK820] sendTftSystemInfo error:', err);
        return false;
      }
    });
  }

  public async uploadTftAnimation(
    payload: TftUploadPayload,
    onProgress?: (percent: number) => void,
  ): Promise<boolean> {
    return this.enqueue(async () => {
      if (!this.ensureConnected()) return false;
      try {
        const header = buildTftDelayHeader(payload.delays);
        const pixels = Uint8Array.from(payload.rgb565);
        const full = new Uint8Array(header.length + pixels.length);
        full.set(header, 0);
        full.set(pixels, header.length);

        const useUsbTft = this.connectionType === 'USB' && this.tftDevice !== null;
        const target = useUsbTft ? this.tftDevice! : this.device!;
        const reportLen = useUsbTft ? 4096 : this.reportLength;
        const chunkCap = reportLen - 8;
        const totalChunks = Math.ceil(full.length / chunkCap);

        for (let idx = 0; idx < totalChunks; idx++) {
          const start = idx * chunkCap;
          const chunk = new Uint8Array(chunkCap).fill(0);
          chunk.set(full.subarray(start, Math.min(start + chunkCap, full.length)));

          const customHeader = new Uint8Array(8).fill(0);
          customHeader[0] = 0xaa;
          customHeader[1] = CMD.SET_TFT_USER_ANIMATION;
          customHeader[2] = idx & 0xff;
          customHeader[3] = (idx >> 8) & 0xff;
          customHeader[4] = totalChunks & 0xff;
          customHeader[5] = (totalChunks >> 8) & 0xff;
          customHeader[6] = 80;
          customHeader[7] = 6;

          this.transferPackets({
            handle: target,
            reportLen,
            cmd: CMD.SET_TFT_USER_ANIMATION,
            responseCmd: CMD.SET_LED_USER_ANIMATION,
            contentSize: chunkCap,
            data: chunk,
            customHeader,
            timeoutMs: 2500,
            maxRetries: 3,
          });

          if (onProgress) {
            onProgress(Math.min(99, Math.floor(((idx + 1) / totalChunks) * 100)));
          }
          // Yield to Electron event loop every 8 packets so the progress bar stays live and UI never freezes
          if (idx % 8 === 0) {
            await new Promise((r) => setImmediate(r));
          }
        }

        if (onProgress) onProgress(100);
        return true;
      } catch (err) {
        console.error('[AK820] uploadTftAnimation error:', err);
        return false;
      }
    });
  }

  public async getKeyMatrix(fnLayer = false): Promise<KeyBindingEntry[] | null> {
    return this.enqueue(async () => {
      if (!this.ensureConnected()) return null;
      try {
        const replies = this.transferPackets({
          cmd: fnLayer ? CMD.GET_FN_KEY : CMD.GET_KEY,
          contentSize: 512,
          timeoutMs: 2000,
        });
        const buf = new Uint8Array(replies.length * 24);
        replies.forEach((rep, idx) => buf.set(rep.subarray(8, 32), idx * 24));
        const entries: KeyBindingEntry[] = [];
        for (let i = 0; i < 128; i++) {
          const off = i * 4;
          entries.push({
            keyIndex: i,
            pageType: buf[off] ?? 0,
            param1: buf[off + 1] ?? 0,
            param2: buf[off + 2] ?? 0,
            param3: buf[off + 3] ?? 0,
          });
        }
        return entries;
      } catch (err) {
        console.error('[AK820] getKeyMatrix error:', err);
        return null;
      }
    });
  }

  public async setKeyMatrix(entries: KeyBindingEntry[], fnLayer = false): Promise<boolean> {
    return this.enqueue(async () => {
      if (!this.ensureConnected()) return false;
      try {
        const buf = new Uint8Array(512).fill(0);
        for (const e of entries) {
          if (e.keyIndex >= 0 && e.keyIndex < 128) {
            const off = e.keyIndex * 4;
            buf[off] = e.pageType & 0xff;
            buf[off + 1] = e.param1 & 0xff;
            buf[off + 2] = e.param2 & 0xff;
            buf[off + 3] = e.param3 & 0xff;
          }
        }
        this.transferPackets({
          cmd: fnLayer ? CMD.SET_FN_KEY : CMD.SET_KEY,
          contentSize: 512,
          data: buf,
          timeoutMs: 2000,
        });
        return true;
      } catch (err) {
        console.error('[AK820] setKeyMatrix error:', err);
        return false;
      }
    });
  }

  public async getMacros(): Promise<MacroDef[] | null> {
    return this.enqueue(async () => {
      if (!this.ensureConnected()) return null;
      try {
        const hdrReplies = this.transferPackets({
          cmd: CMD.GET_MACRO,
          contentSize: 400,
          addrStart: 0,
          timeoutMs: 2000,
        });
        const hdr = new Uint8Array(hdrReplies.length * 24);
        hdrReplies.forEach((rep, idx) => hdr.set(rep.subarray(8, 32), idx * 24));

        const macros: MacroDef[] = [];
        for (let id = 0; id < 100; id++) {
          const off = id * 4;
          const ptr =
            (hdr[off] | (hdr[off + 1] << 8) | (hdr[off + 2] << 16) | (hdr[off + 3] << 24)) >>> 0;
          if (ptr === 0 || ptr > 32768) continue;

          try {
            const lenRep = this.transferPackets({
              cmd: CMD.GET_MACRO,
              contentSize: 4,
              addrStart: ptr,
              timeoutMs: 1500,
            });
            const meta = lenRep[0].subarray(8, 12);
            const rawCount = meta[0] | (meta[1] << 8);
            const actionCount = Math.floor(rawCount / 2);
            const actions: MacroAction[] = [];

            if (actionCount > 0 && actionCount <= 200) {
              const bodyRep = this.transferPackets({
                cmd: CMD.GET_MACRO,
                contentSize: actionCount * 4,
                addrStart: ptr + 4,
                timeoutMs: 2000,
              });
              const body = new Uint8Array(bodyRep.length * 24);
              bodyRep.forEach((rep, idx) => body.set(rep.subarray(8, 32), idx * 24));
              for (let a = 0; a < actionCount; a++) {
                const ao = a * 4;
                const delay = body[ao] | (body[ao + 1] << 8);
                const keyCode = body[ao + 2];
                const flags = body[ao + 3];
                actions.push({
                  isPress: Boolean(flags & 128),
                  actionType: (flags >> 4) & 7,
                  keyCode,
                  delay,
                });
              }
            }
            macros.push({ macroId: id, name: `Macro ${id + 1}`, actions });
          } catch {
            // skip unreadable macro slot
          }
        }
        return macros;
      } catch (err) {
        console.error('[AK820] getMacros error:', err);
        return null;
      }
    });
  }

  public async setMacros(macros: MacroDef[]): Promise<boolean> {
    return this.enqueue(async () => {
      if (!this.ensureConnected()) return false;
      try {
        const indexTable = new Uint8Array(400).fill(0);
        let addr = 400;
        const blocks: Uint8Array[] = [];

        for (const m of macros) {
          if (m.macroId < 0 || m.macroId >= 100 || m.actions.length === 0) continue;
          const size = 4 + m.actions.length * 4;
          const block = new Uint8Array(size).fill(0);
          const countVal = m.actions.length * 2;
          block[0] = countVal & 0xff;
          block[1] = (countVal >> 8) & 0xff;

          for (let i = 0; i < m.actions.length; i++) {
            const act = m.actions[i];
            const off = 4 + i * 4;
            block[off] = act.delay & 0xff;
            block[off + 1] = (act.delay >> 8) & 0xff;
            block[off + 2] = act.keyCode & 0xff;
            block[off + 3] =
              act.actionType === 1 || act.actionType === 2
                ? act.isPress
                  ? 144
                  : 16
                : act.isPress
                  ? 176
                  : 48;
          }

          const io = m.macroId * 4;
          indexTable[io] = addr & 0xff;
          indexTable[io + 1] = (addr >> 8) & 0xff;
          indexTable[io + 2] = (addr >> 16) & 0xff;
          indexTable[io + 3] = (addr >> 24) & 0xff;

          blocks.push(block);
          addr += size;
        }

        this.transferPackets({
          cmd: CMD.SET_MACRO,
          contentSize: 400,
          addrStart: 0,
          data: indexTable,
          timeoutMs: 2000,
        });

        const totalBody = blocks.reduce((s, b) => s + b.length, 0);
        if (totalBody > 0) {
          const body = new Uint8Array(totalBody);
          let off = 0;
          for (const b of blocks) {
            body.set(b, off);
            off += b.length;
          }
          this.transferPackets({
            cmd: CMD.SET_MACRO,
            contentSize: totalBody,
            addrStart: 400,
            data: body,
            timeoutMs: 2500,
          });
        }
        return true;
      } catch (err) {
        console.error('[AK820] setMacros error:', err);
        return false;
      }
    });
  }
}
