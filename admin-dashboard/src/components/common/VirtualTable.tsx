import React, { FC } from 'react';
import { Table } from 'antd';
import type { TableProps } from 'antd';
import VirtualList from 'rc-virtual-list';

interface VirtualTableProps<T> extends TableProps<T> {
  rowHeight?: number;
}

/**
 * 虚拟滚动表格组件
 * 用于优化大数据量的表格渲染性能
 */
const VirtualTable = <T extends object>(props: VirtualTableProps<T>) => {
  const { columns, scroll, rowHeight = 54, ...restProps } = props;

  const scrollY = (scroll && scroll.y) || 400;

  return (
    <Table
      {...restProps}
      columns={columns}
      scroll={{ ...scroll, y: scrollY }}
      components={{
        body: {
          wrapper: ({ children }) => (
            <VirtualList
              data={restProps.dataSource || []}
              height={Number(scrollY)}
              itemHeight={rowHeight}
              itemKey="key"
            >
              {(item, index) => {
                const rowData = item as T;
                // 获取组件的render属性返回的内容
                const trProps = restProps.onRow ? restProps.onRow(rowData, index) : {};
                return (
                  <tr {...trProps} key={index} data-row-key={index}>
                    {columns?.map((column, colIndex) => {
                      const key = column.dataIndex?.toString() || column.key?.toString() || colIndex;
                      const content = column.render
                        ? column.render(
                          (rowData as any)[column.dataIndex as string],
                          rowData,
                          index
                        )
                        : (rowData as any)[column.dataIndex as string];

                      return (
                        <td key={key} title={typeof content === 'string' ? content : undefined}>
                          {content}
                        </td>
                      );
                    })}
                  </tr>
                );
              }}
            </VirtualList>
          ),
        },
      }}
    />
  );
};

export default VirtualTable; 