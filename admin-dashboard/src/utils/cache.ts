// 请求缓存管理
const requestCache = new Map<string, any>();

/**
 * 清除缓存
 * @param keyPattern 缓存键模式，可以是部分URL或正则表达式
 */
export function clearCache(keyPattern?: string) {
  console.log('正在清除缓存，模式:', keyPattern);

  if (keyPattern) {
    // 清除匹配特定模式的缓存
    const regex = new RegExp(keyPattern);
    const keysToDelete: string[] = [];

    requestCache.forEach((_, key) => {
      if (regex.test(key)) {
        keysToDelete.push(key);
      }
    });

    keysToDelete.forEach(key => {
      requestCache.delete(key);
      console.log(`已清除缓存: ${key}`);
    });

    console.log(`总共清除了 ${keysToDelete.length} 条缓存记录`);
  } else {
    // 清除所有缓存
    const count = requestCache.size;
    requestCache.clear();
    console.log(`已清除所有缓存，共 ${count} 条记录`);
  }
}

// 导出缓存实例
export { requestCache };

// 默认导出缓存工具
export default {
  clear: clearCache,
  cache: requestCache
}; 