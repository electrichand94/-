/**
 * 图片URL测试工具
 * 用于验证图片路径是否正确生成
 */

import { getApiServerUrl } from './config';

// 图片URL处理函数
const getImageUrl = (imagePath) => {
  if (!imagePath) {
    return 'https://via.placeholder.com/300x300?text=No+Image';
  }

  // 如果已经是完整URL，需要处理localhost的情况
  if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
    // 将localhost替换为实际的服务器地址（适用于React Native）
    if (imagePath.includes('localhost:3002')) {
      const serverUrl = getApiServerUrl();
      return imagePath.replace('http://localhost:3002', serverUrl);
    }
    return imagePath;
  }

  // 如果是相对路径，拼接服务器地址
  const serverUrl = getApiServerUrl();
  return `${serverUrl}${imagePath.startsWith('/') ? '' : '/'}${imagePath}`;
};

// 测试图片URL是否可访问
const testImageAccess = async (imageUrl) => {
  try {
    const response = await fetch(imageUrl, { method: 'HEAD' });
    return {
      url: imageUrl,
      accessible: response.ok,
      status: response.status,
      statusText: response.statusText
    };
  } catch (error) {
    return {
      url: imageUrl,
      accessible: false,
      error: error.message
    };
  }
};

// 测试不同类型的图片路径
const testImageUrls = async () => {
  console.log('=== 图片URL测试 ===');

  const testCases = [
    // 实际存在的图片
    '/uploads/banners/0380b4a0-59a5-462f-aafe-90efdb15c3ce.jpg',
    '/uploads/products/973d3b94-8d69-4ad4-89c3-06b49c33df34.png',

    // 相对路径
    'uploads/banners/0380b4a0-59a5-462f-aafe-90efdb15c3ce.jpg',
    'uploads/products/973d3b94-8d69-4ad4-89c3-06b49c33df34.png',

    // 完整URL
    'https://via.placeholder.com/300x300?text=Test',

    // 空值
    '',
    null,
    undefined
  ];

  console.log('当前服务器地址:', getApiServerUrl());
  console.log('');

  for (let i = 0; i < testCases.length; i++) {
    const testCase = testCases[i];
    const result = getImageUrl(testCase);
    console.log(`测试 ${i + 1}: "${testCase}" -> "${result}"`);

    if (result && result !== 'https://via.placeholder.com/300x300?text=No+Image') {
      const accessTest = await testImageAccess(result);
      console.log(`  访问测试:`, accessTest);
    }
    console.log('');
  }

  console.log('=== 测试完成 ===');
};

// 测试当前应用中的图片URL
const testCurrentAppImages = async () => {
  console.log('=== 当前应用图片测试 ===');

  // 模拟一些可能的图片路径
  const mockImagePaths = [
    '/uploads/banners/0380b4a0-59a5-462f-aafe-90efdb15c3ce.jpg',
    '/uploads/products/973d3b94-8d69-4ad4-89c3-06b49c33df34.png'
  ];

  for (const imagePath of mockImagePaths) {
    const fullUrl = getImageUrl(imagePath);
    console.log(`图片路径: ${imagePath}`);
    console.log(`完整URL: ${fullUrl}`);

    const accessTest = await testImageAccess(fullUrl);
    console.log(`访问结果:`, accessTest);
    console.log('---');
  }
};

export { getImageUrl, testImageUrls, testImageAccess, testCurrentAppImages };
