/** WebSocket 客户端 — 用于 OpenClaw Gateway 实时通信 */
import { InstanceConfig, WSChallenge, WSMessage, ApiResult, SessionInfo } from '../api/types';

type MessageHandler = (msg: WSMessage) => void;

export class GatewayWS {
  private ws: WebSocket | null = null;
  private config: InstanceConfig;
  private handlers: Map<string, MessageHandler> = new Map();
  private pendingRequests: Map<string, {
    resolve: (data: unknown) => void;
    reject: (err: Error) => void;
  }> = new Map();
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private heartbeatTimer: ReturnType<typeof setInterval> | null = null;
  private idCounter = 0;

  constructor(config: InstanceConfig) {
    this.config = config;
  }

  /** 更新配置（用于切换实例时复用连接） */
  updateConfig(config: InstanceConfig) {
    this.config = config;
  }

  /** 建立 WebSocket 连接 + 挑战-响应认证 */
  connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.disconnect();

      const protocol = this.config.useHttps ? 'wss' : 'ws';
      const url = `${protocol}://${this.config.host}:${this.config.port}`;

      this.ws = new WebSocket(url);

      this.ws.onopen = () => {
        // 连接建立后等待 server 发送 challenge
      };

      this.ws.onmessage = (event) => {
        try {
          const msg: WSMessage = JSON.parse(event.data);

          // 处理挑战-响应认证
          if (msg.type === 'connect.challenge') {
            const challenge = msg as unknown as WSChallenge;
            this.sendAuth(challenge);
            resolve();
            return;
          }

          // 处理 pending request 的响应
          if (msg.id && this.pendingRequests.has(msg.id)) {
            const pending = this.pendingRequests.get(msg.id)!;
            this.pendingRequests.delete(msg.id);
            if (msg.error) {
              pending.reject(new Error(msg.error));
            } else {
              pending.resolve(msg.result);
            }
            return;
          }

          // 分发给注册的 handler
          for (const [type, handler] of this.handlers) {
            if (msg.type === type || type === '*') {
              handler(msg);
            }
          }
        } catch {
          // 忽略非 JSON 消息
        }
      };

      this.ws.onerror = (err) => {
        reject(new Error('WebSocket 连接失败'));
      };

      this.ws.onclose = () => {
        this.startHeartbeat(false);
        // 尝试重连
        if (this.reconnectTimer === null) {
          this.reconnectTimer = setTimeout(() => {
            this.reconnectTimer = null;
            this.connect().catch(() => {
              // 重连失败，静默处理
            });
          }, 5000);
        }
      };
    });
  }

  /** 发送认证响应（challenge-response） */
  private sendAuth(challenge: WSChallenge) {
    // OpenClaw 使用 token 签名作为认证响应
    // 简单实现：直接发送 token（与 bearer token 等效）
    const authMsg = {
      type: 'connect.auth',
      token: this.config.token,
      nonce: challenge.nonce,
    };
    this.ws?.send(JSON.stringify(authMsg));

    // 启动心跳
    this.startHeartbeat(true);
  }

  /** 发送 WS 请求并等待响应 */
  request(method: string, params?: Record<string, unknown>): Promise<unknown> {
    return new Promise((resolve, reject) => {
      if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
        reject(new Error('WebSocket 未连接'));
        return;
      }

      const id = `req_${++this.idCounter}`;
      this.pendingRequests.set(id, { resolve, reject });

      const msg = JSON.stringify({
        type: method,
        id,
        ...(params ? { params } : {}),
      });

      this.ws.send(msg);

      // 超时保护
      setTimeout(() => {
        if (this.pendingRequests.has(id)) {
          this.pendingRequests.delete(id);
          reject(new Error(`请求超时: ${method}`));
        }
      }, 15000);
    });
  }

  /** 注册消息处理器 */
  on(type: string, handler: MessageHandler) {
    this.handlers.set(type, handler);
  }

  /** 移除消息处理器 */
  off(type: string) {
    this.handlers.delete(type);
  }

  /** 心跳保持 */
  private startHeartbeat(active: boolean) {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    if (active) {
      this.heartbeatTimer = setInterval(() => {
        if (this.ws?.readyState === WebSocket.OPEN) {
          this.ws.send(JSON.stringify({ type: 'ping' }));
        }
      }, 30000);
    }
  }

  /** 断开连接 */
  disconnect() {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.pendingRequests.forEach(({ reject }) => {
      reject(new Error('连接已断开'));
    });
    this.pendingRequests.clear();
  }

  /** 连接状态 */
  get isConnected() {
    return this.ws?.readyState === WebSocket.OPEN;
  }
}

/** 工具方法：获取会话列表 */
export async function listSessions(ws: GatewayWS): Promise<ApiResult<SessionInfo[]>> {
  try {
    const result = await ws.request('sessions.list');
    const sessions = Array.isArray(result) ? result : [];
    return { success: true, data: sessions as SessionInfo[] };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : '获取会话失败';
    return { success: false, error: message };
  }
}

/** 工具方法：获取配置 */
export async function getConfig(ws: GatewayWS): Promise<ApiResult<unknown>> {
  try {
    const result = await ws.request('config.get');
    return { success: true, data: result };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : '获取配置失败';
    return { success: false, error: message };
  }
}
