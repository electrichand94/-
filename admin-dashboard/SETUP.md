# 快速设置指南

## 🚀 快速开始

### 1. 清理并重新安装依赖

```bash
# 删除现有依赖
rm -rf node_modules package-lock.json yarn.lock

# 重新安装（使用 --legacy-peer-deps 解决依赖冲突）
npm install --legacy-peer-deps
```

### 2. 启动开发服务器

```bash
npm run dev
```

## 🔧 故障排除

### 如果遇到 TypeScript 错误

1. **清理 TypeScript 缓存**
```bash
rm -rf node_modules/.cache
rm -rf .vite
```

2. **重新安装依赖**
```bash
npm install --legacy-peer-deps
```

### 如果遇到 Vite 版本问题

当前项目已降级到 Vite 4.x 版本以确保兼容性：
- Vite: 4.5.3
- React: 18.2.0
- TypeScript: 5.2.2

### 如果遇到 ESLint 错误

项目已配置简化的 ESLint 规则，如果仍有问题：

```bash
# 跳过 ESLint 检查启动
npm run dev -- --no-lint
```

### 如果遇到依赖冲突

```bash
# 使用 npm 强制解决依赖
npm install --legacy-peer-deps --force

# 或者清除 npm 缓存
npm cache clean --force
npm install --legacy-peer-deps
```

## 📋 环境要求

- Node.js >= 16.0.0
- npm >= 8.0.0
- 推荐使用 Node.js 18.x LTS

## 🎯 验证安装

启动成功后，您应该看到：

```
  VITE v4.5.3  ready in xxx ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
```

然后在浏览器中访问 http://localhost:5173

## 🔑 测试账户

- **超级管理员**: admin / admin123
- **店铺老板**: seller1 / seller123  
- **客服人员**: service1 / service123

## 📞 获取帮助

如果仍然遇到问题：

1. 检查 Node.js 版本：`node --version`
2. 检查 npm 版本：`npm --version`
3. 查看完整错误日志
4. 尝试使用 yarn 替代 npm：
   ```bash
   yarn install
   yarn dev
   ```

## 🔄 完全重置

如果所有方法都不行，完全重置项目：

```bash
# 删除所有生成的文件
rm -rf node_modules
rm -rf .vite
rm -rf dist
rm package-lock.json
rm yarn.lock

# 重新安装
npm install --legacy-peer-deps

# 启动
npm run dev
```
