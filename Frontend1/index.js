/**
 * @format
 */

import { AppRegistry } from 'react-native';
import App from './App';
import { name as appName } from './app.json';

// 全局API连接配置
// 如果需要使用adb端口转发方式连接API，请设置为true
// 使用方法: adb reverse tcp:3002 tcp:3002
global.__USE_PORT_FORWARD__ = true;

// 如果需要使用主机IP方式连接API，请设置为true
global.__USE_HOST_IP__ = false;

// 调试信息
console.log(`🚀 应用启动 - API连接模式: ${global.__USE_PORT_FORWARD__ ? '端口转发' : global.__USE_HOST_IP__ ? '主机IP' : '模拟器地址'}`);

AppRegistry.registerComponent(appName, () => App);
