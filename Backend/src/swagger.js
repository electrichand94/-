/**
 * Swagger/OpenAPI 文档配置
 * 为API提供交互式文档
 */

const swaggerJsdoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');

// Swagger配置选项
const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: '京东模拟电商平台 API',
      version: '1.0.0',
      description: '用于电商平台的RESTful API文档',
      contact: {
        name: '开发团队',
        email: 'dev@example.com'
      },
      license: {
        name: 'MIT',
        url: 'https://opensource.org/licenses/MIT'
      }
    },
    servers: [
      {
        url: 'http://localhost:3002/api',
        description: '开发服务器'
      },
      {
        url: 'https://api.example.com/api',
        description: '生产服务器'
      }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT'
        }
      }
    },
    security: [
      {
        bearerAuth: []
      }
    ]
  },
  // 在这里指定API路由文件和模型文件的路径模式
  apis: [
    './src/routes/*.js',
    './src/models/*.js',
    './src/controllers/*.js'
  ],
};

// 生成Swagger规范
const specs = swaggerJsdoc(options);

// 导出Swagger相关模块
module.exports = {
  specs,
  swaggerUi
}; 