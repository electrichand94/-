/**
 * 检查后端服务状态
 */

const axios = require('axios');

const API_BASE = 'http://localhost:3002';

async function checkServer() {
  console.log('🔍 检查后端服务状态...\n');
  
  try {
    // 检查健康状态
    console.log('1. 检查健康状态...');
    const healthResponse = await axios.get(`${API_BASE}/health`);
    console.log('✅ 健康检查通过:', healthResponse.data);
    
    // 检查API基础路径
    console.log('\n2. 检查API基础路径...');
    try {
      const apiResponse = await axios.get(`${API_BASE}/api`);
      console.log('✅ API路径可访问');
    } catch (error) {
      if (error.response && error.response.status === 404) {
        console.log('⚠️ API基础路径返回404，这是正常的');
      } else {
        console.log('❌ API路径检查失败:', error.message);
      }
    }
    
    // 检查analytics路由
    console.log('\n3. 检查analytics路由...');
    try {
      // 尝试发送一个测试PV记录
      const pvResponse = await axios.post(`${API_BASE}/api/analytics/pageview`, {
        page: 'test-page',
        userAgent: 'test-agent',
        ip: '127.0.0.1'
      });
      console.log('✅ PV记录接口正常:', pvResponse.data.message);
    } catch (error) {
      console.log('❌ PV记录接口失败:', error.message);
      if (error.response) {
        console.log('   状态码:', error.response.status);
        console.log('   响应:', error.response.data);
      }
    }
    
    console.log('\n✅ 服务器状态检查完成');
    
  } catch (error) {
    console.error('❌ 服务器连接失败:', error.message);
    console.log('\n请确保:');
    console.log('1. 后端服务器正在运行 (npm start)');
    console.log('2. 服务器监听在端口3002');
    console.log('3. 没有防火墙阻止连接');
  }
}

checkServer();
