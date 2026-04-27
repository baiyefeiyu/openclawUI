/** HTTP 客户端 — 用于 OpenClaw Gateway REST API */
import axios, { AxiosInstance } from 'axios';
import { InstanceConfig, ApiResult, HealthResponse } from './types';

/** 为指定实例创建 Axios 实例 */
export function createHttpClient(config: InstanceConfig): AxiosInstance {
  const protocol = config.useHttps ? 'https' : 'http';
  return axios.create({
    baseURL: `${protocol}://${config.host}:${config.port}`,
    timeout: 10000,
    headers: {
      'Authorization': `Bearer ${config.token}`,
    },
  });
}

/** 检查 Gateway 健康状态（GET /health） */
export async function checkHealth(
  config: InstanceConfig
): Promise<ApiResult<HealthResponse>> {
  try {
    const client = createHttpClient(config);
    const res = await client.get('/health');
    return { success: true, data: res.data };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : '连接失败';
    return { success: false, error: message };
  }
}

/** 查询 Gateway 状态（GET /status） */
export async function checkStatus(
  config: InstanceConfig
): Promise<ApiResult<unknown>> {
  try {
    const client = createHttpClient(config);
    const res = await client.get('/status');
    return { success: true, data: res.data };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : '状态查询失败';
    return { success: false, error: message };
  }
}
