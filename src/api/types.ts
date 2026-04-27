/** OpenClaw Gateway API 类型定义 */

/** 实例配置（本地存储） */
export interface InstanceConfig {
  id: string;
  name: string;
  host: string;       // 如 "192.168.1.100" 或 "tailscale-host"
  port: number;       // 默认 18789
  token: string;      // gateway.auth.token
  group?: string;     // 分组标签
  useHttps?: boolean; // 是否使用 wss/https
}

/** 实例运行状态 */
export interface InstanceStatus {
  online: boolean;
  gatewayRunning: boolean;
  model?: string;
  sessionId?: string;
  lastSeen?: Date;
  error?: string;
}

/** Gateway /health 响应 */
export interface HealthResponse {
  status: string;
  gateway: {
    connected: boolean;
    model?: string;
  };
}

/** WebSocket 挑战-响应握手帧 */
export interface WSChallenge {
  type: 'connect.challenge';
  nonce: string;
}

export interface WSAuthResponse {
  type: 'connect.auth';
  token: string;
  nonce: string;
}

/** WebSocket 通用消息帧 */
export interface WSMessage {
  type: string;
  id?: string;
  result?: unknown;
  error?: string;
  payload?: unknown;
}

/** 会话信息 */
export interface SessionInfo {
  id: string;
  name?: string;
  createdAt?: string;
  lastActive?: string;
  status?: string;
}

/** API 调用结果包装 */
export interface ApiResult<T> {
  success: boolean;
  data?: T;
  error?: string;
}
