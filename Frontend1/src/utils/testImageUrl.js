/**
 * 测试图片URL转换逻辑
 */

import { getApiServerUrl } from './config';

// 图片URL处理函数（与SmartImage中的逻辑一致）
const getImageUrl = (imagePath, quality) => {
  if (!imagePath) {
    return '';
  }

  // 如果是对象形式
  if (typeof imagePath === 'object' && imagePath.uri) {
    imagePath = imagePath.uri;
  }

  // 如果是字符串
  if (typeof imagePath === 'string') {
    // 如果已经是完整URL，需要处理localhost的情况
    if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
      // 将localhost替换为实际的服务器地址（适用于React Native）
      if (imagePath.includes('localhost:3002')) {
        const serverUrl = getApiServerUrl();
        const updatedUrl = imagePath.replace('http://localhost:3002', serverUrl);
        
        // 根据质量参数添加查询参数
        if (quality && quality !== 'high') {
          const separator = updatedUrl.includes('?') ? '&' : '?';
          return `${updatedUrl}${separator}quality=${quality}`;
        }
        
        return updatedUrl;
      }
      return imagePath;
    }

    // 如果是相对路径，拼接服务器地址
    const serverUrl = getApiServerUrl();
    let fullUrl = `${serverUrl}${imagePath.startsWith('/') ? '' : '/'}${imagePath}`;
    
    // 根据质量参数添加查询参数
    if (quality && quality !== 'high') {
      const separator = fullUrl.includes('?') ? '&' : '?';
      fullUrl += `${separator}quality=${quality}`;
    }
    
    return fullUrl;
  }

  return '';
};

// 测试用例
const testCases = [
  'http://localhost:3002/uploads/products/38e1e152-c310-4717-83f9-92890496ea80.jpeg',
  'http://localhost:3002/uploads/products/f5144a6c-8711-4a58-bfe7-773539838905.webp',
  '/uploads/products/test.jpg',
  'https://example.com/image.jpg',
  ''
];

console.log('=== 图片URL转换测试 ===');
console.log('服务器地址:', getApiServerUrl());
console.log('');

testCases.forEach((testCase, index) => {
  const result = getImageUrl(testCase, 'medium');
  console.log(`测试 ${index + 1}:`);
  console.log(`  输入: ${testCase}`);
  console.log(`  输出: ${result}`);
  console.log('');
});

export { getImageUrl };
