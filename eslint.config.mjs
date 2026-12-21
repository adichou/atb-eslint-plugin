// 本仓自检复用公共配置工厂，JSON parser 和清单规则由工厂固定接线。
import { createConfig as createLayoutConfig } from './scripts/config.mjs';

export function createConfig() {
  return createLayoutConfig({
    envEntries: [{ name: 'ATB_DEBUG_CLEANUP', description: '输出测试生命周期清理检查的诊断日志' }],
  });
}

export default createConfig();
