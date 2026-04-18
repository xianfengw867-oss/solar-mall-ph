'use client';

import React from 'react';
import { useForm } from '@payloadcms/ui';
// 保持你现有的 excelExporter 导入路径
import { exportToExcel } from '../utilities/excelExporter';

/**
 * 版本号及代码行数：V009 | 60 Lines
 * 文件路径：src/components/ExportButton.tsx
 * 修改点：切换为命名导出 (Named Export)，提升 Next.js 15 编译器识别精度，解决 importMap 偶发的 undefined 报错。
 */

interface ExportButtonProps {
    label: string;
    mappings: any[];
    fileName: string;
    color?: string;
    arrayPath?: string;
}

export const ExportButton: React.FC<ExportButtonProps> = ({
    label,
    mappings,
    fileName,
    color = '#00897b',
    arrayPath
}) => {
    const { getData } = useForm();

    const handleExport = () => {
        const formData = getData();

        // 核心逻辑：处理数组路径（如订单行 items）
        if (arrayPath && formData[arrayPath]) {
            const items = formData[arrayPath];

            // 为每一行生成展平后的导出数据
            const rows = items.map((item: any) => {
                // 复制父级数据（如 orderNumber, fullName）
                const rowData = { ...formData };

                // 将子项字段带上 _item. 前缀注入，匹配映射路径
                Object.keys(item).forEach(key => {
                    rowData[`_item.${key}`] = item[key];
                });

                return rowData;
            });

            exportToExcel(rows, mappings, fileName);
        } else {
            // 普通单表单导出
            exportToExcel([formData], mappings, fileName);
        }
    };

    return (
        <button
            type="button"
            onClick={handleExport}
            style={{
                padding: '6px 14px',
                backgroundColor: color,
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '12px',
                fontWeight: 'bold',
                marginBottom: '10px',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                transition: 'opacity 0.2s'
            }}
            onMouseOver={(e) => (e.currentTarget.style.opacity = '0.8')}
            onMouseOut={(e) => (e.currentTarget.style.opacity = '1.0')}
        >
            📥 {label}
        </button>
    );
};