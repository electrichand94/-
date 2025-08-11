module.exports = {
  presets: ['module:@react-native/babel-preset'],
  plugins: [
    'react-native-reanimated/plugin',
    [
      'babel-plugin-module-resolver',
      {
        root: ['./src'],
        extensions: ['.ios.js', '.android.js', '.js', '.ts', '.tsx', '.json'],
        alias: {
          '@': ['./src'],
          '@components': ['./src/components'],
          '@screens': ['./src/screens'],
          '@utils': ['./src/utils'],
          '@services': ['./src/services'],
          '@hooks': ['./src/hooks'],
          '@contexts': ['./src/contexts'],
          '@assets': ['./src/assets'],
        },
      },
    ],
  ],
};
