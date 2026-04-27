/** 验证工具函数 */

/** 验证地址格式（支持 IP、域名、hostname） */
export function validateHost(host: string): string | null {
  if (!host.trim()) return '地址不能为空';

  // IP 地址格式
  const ipRegex = /^(\d{1,3}\.){3}\d{1,3}$/;
  // 域名格式
  const domainRegex = /^[a-zA-Z0-9]([a-zA-Z0-9\-]*[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9\-]*[a-zA-Z0-9])?)*$/;
  // 简单 hostname（如 Tailscale 节点名）
  const hostnameRegex = /^[a-zA-Z0-9\-_.]+$/;

  if (ipRegex.test(host) || domainRegex.test(host) || hostnameRegex.test(host)) {
    return null;
  }

  return '地址格式不正确';
}

/** 验证端口 */
export function validatePort(port: number | string): string | null {
  const num = typeof port === 'string' ? parseInt(port, 10) : port;
  if (isNaN(num) || num < 1 || num > 65535) {
    return '端口必须在 1-65535 之间';
  }
  return null;
}

/** 验证 Token */
export function validateToken(token: string): string | null {
  if (!token.trim()) return 'Token 不能为空';
  if (token.length < 4) return 'Token 长度过短';
  return null;
}

/** 生成唯一 ID */
export function generateId(): string {
  return `inst_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}
