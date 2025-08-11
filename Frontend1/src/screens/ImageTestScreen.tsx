/**
 * 图片测试屏幕
 * 用于调试移动端图片加载问题
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Image,
  Dimensions,
} from 'react-native';
import { getApiServerUrl, getImageUrl } from '../utils/config';
import { testImageUrls, testCurrentAppImages, testImageAccess } from '../utils/imageUrlTest';
import SmartImage from '../components/common/SmartImage';

const { width } = Dimensions.get('window');

const ImageTestScreen: React.FC = () => {
  const [testResults, setTestResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // 测试图片URL列表
  const testImages = [
    '/uploads/banners/0380b4a0-59a5-462f-aafe-90efdb15c3ce.jpg',
    '/uploads/products/973d3b94-8d69-4ad4-89c3-06b49c33df34.png',
    'uploads/banners/0380b4a0-59a5-462f-aafe-90efdb15c3ce.jpg',
    'https://via.placeholder.com/300x300?text=Placeholder',
  ];

  useEffect(() => {
    runImageTests();
  }, []);

  const runImageTests = async () => {
    setLoading(true);
    const results = [];

    console.log('开始图片测试...');
    console.log('服务器地址:', getApiServerUrl());

    for (const imagePath of testImages) {
      const fullUrl = getImageUrl(imagePath);
      const accessTest = await testImageAccess(fullUrl);

      results.push({
        originalPath: imagePath,
        fullUrl,
        ...accessTest,
      });

      console.log(`测试: ${imagePath} -> ${fullUrl}`, accessTest);
    }

    setTestResults(results);
    setLoading(false);
  };

  const handleRunConsoleTests = async () => {
    console.log('运行控制台测试...');
    await testImageUrls();
    await testCurrentAppImages();
    Alert.alert('测试完成', '请查看控制台输出');
  };

  const renderTestResult = (result: any, index: number) => (
    <View key={index} style={styles.testItem}>
      <Text style={styles.testTitle}>测试 {index + 1}</Text>
      <Text style={styles.testPath}>原始路径: {result.originalPath}</Text>
      <Text style={styles.testUrl}>完整URL: {result.fullUrl}</Text>
      <Text style={[
        styles.testStatus,
        { color: result.accessible ? '#4CAF50' : '#F44336' }
      ]}>
        状态: {result.accessible ? '可访问' : '不可访问'}
        {result.status && ` (${result.status})`}
      </Text>
      {result.error && (
        <Text style={styles.testError}>错误: {result.error}</Text>
      )}

      {/* 使用原生Image组件测试 */}
      <View style={styles.imageContainer}>
        <Text style={styles.imageLabel}>原生Image:</Text>
        <Image
          source={{ uri: result.fullUrl }}
          style={styles.testImage}
          onLoad={() => console.log('原生Image加载成功:', result.fullUrl)}
          onError={(error) => console.log('原生Image加载失败:', error.nativeEvent.error)}
        />
      </View>

      {/* 使用SmartImage组件测试 */}
      <View style={styles.imageContainer}>
        <Text style={styles.imageLabel}>SmartImage:</Text>
        <SmartImage
          source={result.originalPath}
          style={styles.testImage}
          width={100}
          height={100}
          onLoad={() => console.log('SmartImage加载成功:', result.fullUrl)}
          onError={(error) => console.log('SmartImage加载失败:', error)}
        />
      </View>
    </View>
  );

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>图片加载测试</Text>
        <Text style={styles.subtitle}>服务器: {getApiServerUrl()}</Text>
      </View>

      <View style={styles.buttonContainer}>
        <TouchableOpacity
          style={styles.button}
          onPress={runImageTests}
          disabled={loading}
        >
          <Text style={styles.buttonText}>
            {loading ? '测试中...' : '重新测试'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.secondaryButton]}
          onPress={handleRunConsoleTests}
        >
          <Text style={styles.buttonText}>控制台测试</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.resultsContainer}>
        {testResults.map(renderTestResult)}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    padding: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
  },
  buttonContainer: {
    flexDirection: 'row',
    padding: 20,
    gap: 10,
  },
  button: {
    flex: 1,
    backgroundColor: '#007AFF',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  secondaryButton: {
    backgroundColor: '#34C759',
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  resultsContainer: {
    padding: 20,
  },
  testItem: {
    backgroundColor: '#fff',
    padding: 15,
    marginBottom: 15,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  testTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
  },
  testPath: {
    fontSize: 12,
    color: '#666',
    marginBottom: 5,
  },
  testUrl: {
    fontSize: 12,
    color: '#007AFF',
    marginBottom: 5,
  },
  testStatus: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 5,
  },
  testError: {
    fontSize: 12,
    color: '#F44336',
    marginBottom: 10,
  },
  imageContainer: {
    marginTop: 10,
    padding: 10,
    backgroundColor: '#f9f9f9',
    borderRadius: 5,
  },
  imageLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 5,
  },
  testImage: {
    width: 100,
    height: 100,
    backgroundColor: '#e0e0e0',
    borderRadius: 5,
  },
});

export default ImageTestScreen;
