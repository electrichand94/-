/**
 * 测试移动端与后端的连接
 */

const axios = require('axios');

// 测试不同的API端点
const testEndpoints = [
  'http://localhost:3002/api/products',
  'http://10.0.2.2:3002/api/products',
  'http://127.0.0.1:3002/api/products'
];

async function testConnection() {
  console.log('开始测试后端连接...\n');

  for (const endpoint of testEndpoints) {
    try {
      console.log(`测试端点: ${endpoint}`);
      const startTime = Date.now();
      
      const response = await axios.get(endpoint, {
        timeout: 10000,
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        }
      });
      
      const endTime = Date.now();
      const responseTime = endTime - startTime;
      
      console.log(`✅ 连接成功!`);
      console.log(`   响应时间: ${responseTime}ms`);
      console.log(`   状态码: ${response.status}`);
      console.log(`   数据长度: ${JSON.stringify(response.data).length} 字符`);
      console.log(`   产品数量: ${response.data?.products?.length || response.data?.length || '未知'}`);
      console.log('');
      
    } catch (error) {
      console.log(`❌ 连接失败!`);
      console.log(`   错误类型: ${error.code || error.name}`);
      console.log(`   错误信息: ${error.message}`);
      if (error.response) {
        console.log(`   HTTP状态: ${error.response.status}`);
        console.log(`   响应数据: ${JSON.stringify(error.response.data)}`);
      }
      console.log('');
    }
  }
}

// 运行测试
testConnection().catch(console.error);
