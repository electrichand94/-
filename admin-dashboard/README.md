# Trove 管理后台

基于 React + TypeScript + Ant Design 构建的电商管理后台系统。

## 技术栈

- **框架**: React 18 + TypeScript
- **UI库**: Ant Design 5.x
- **状态管理**: Redux Toolkit
- **路由**: React Router 6
- **构建工具**: Vite 4
- **图表**: ECharts + echarts-for-react

## 项目结构

```
admin-dashboard/
├── public/                 # 静态资源
├── src/
│   ├── components/         # 可复用组件
│   │   └── common/        # 通用组件
│   │       ├── DataTable.tsx      # 通用数据表格
│   │       ├── SearchFilterBar.tsx # 搜索筛选栏
│   │       └── StatsCards.tsx     # 统计卡片
│   ├── hooks/             # 自定义Hook
│   │   ├── useTableState.ts       # 表格状态管理
│   │   └── useApiCall.ts          # API调用管理
│   ├── pages/             # 页面组件
│   ├── services/          # API服务
│   ├── store/             # Redux状态管理
│   ├── types/             # TypeScript类型定义
│   ├── utils/             # 工具函数
│   │   ├── common.ts      # 通用工具函数
│   │   └── permissions.ts # 权限工具
│   └── App.tsx            # 根组件
├── package.json
└── README.md
```

## 快速开始

### 安装依赖
```bash
npm install
```

### 启动开发服务器
```bash
npm run dev
```

### 构建生产版本
```bash
npm run build
```

## 通用组件使用指南

### DataTable 通用数据表格

```tsx
import DataTable from '../components/common/DataTable';

<DataTable
  columns={columns}
  dataSource={data}
  loading={loading}
  pagination={{
    current: 1,
    pageSize: 20,
    total: 100,
  }}
  showAddButton={true}
  addButtonText="添加数据"
  onAddClick={() => navigate('/create')}
/>
```

### SearchFilterBar 搜索筛选栏

```tsx
import SearchFilterBar from '../components/common/SearchFilterBar';

<SearchFilterBar
  searchValue={searchValue}
  onSearch={handleSearch}
  filterOptions={[
    {
      key: 'status',
      label: '状态',
      placeholder: '选择状态',
      options: [
        { value: 'active', label: '激活' },
        { value: 'inactive', label: '禁用' },
      ],
    },
  ]}
  onFilterChange={handleFilterChange}
  onRefresh={handleRefresh}
  onAdd={() => navigate('/create')}
/>
```

### StatsCards 统计卡片

```tsx
import StatsCards from '../components/common/StatsCards';

<StatsCards
  stats={[
    {
      title: '总数',
      value: 1000,
      prefix: <Icon />,
      valueStyle: { color: '#1890ff' },
    },
  ]}
  span={6}
/>
```

## 自定义Hook使用指南

### useTableState 表格状态管理

```tsx
import { useTableState } from '../hooks/useTableState';

const MyComponent = () => {
  const tableState = useTableState({
    search: '',
    status: '',
  });

  // 使用状态
  const { state, setLoading, setData, setFilters } = tableState;
  
  return (
    <DataTable
      dataSource={state.data}
      loading={state.loading}
      pagination={{
        current: state.current,
        pageSize: state.pageSize,
        total: state.total,
      }}
    />
  );
};
```

### useApiCall API调用管理

```tsx
import { useApiCall } from '../hooks/useApiCall';

const MyComponent = () => {
  const { execute, loading, error } = useApiCall();

  const handleDelete = async (id: string) => {
    await execute(
      () => ApiService.delete(id),
      {
        showSuccessMessage: true,
        successMessage: '删除成功',
        onSuccess: () => {
          // 刷新数据
        }
      }
    );
  };
};
```

## 工具函数使用指南

### 格式化函数

```tsx
import { formatPrice, formatDate, formatDateTime } from '../utils/common';

// 价格格式化
formatPrice(99.99); // "¥99.99"

// 日期格式化
formatDate('2023-01-01'); // "2023/1/1"
formatDateTime('2023-01-01T10:00:00'); // "2023/1/1 上午10:00:00"
```

### 状态标签函数

```tsx
import { getStatusTag, getStockStatus, getRoleTag } from '../utils/common';

// 在表格列中使用
{
  title: '状态',
  dataIndex: 'status',
  render: (status) => getStatusTag(status),
}
```

## 开发规范

### 组件开发
- 使用函数式组件 + Hooks
- 完整的TypeScript类型定义
- 遵循单一职责原则

### 状态管理
- 页面级状态使用useState或自定义Hook
- 全局状态使用Redux Toolkit
- 异步操作使用createAsyncThunk

### 代码风格
- 使用ESLint + Prettier
- 遵循Airbnb代码规范
- 组件和函数添加注释

## 测试账户

- **超级管理员**: admin / admin123
- **店铺老板**: seller1 / seller123  
- **客服人员**: service1 / service123
