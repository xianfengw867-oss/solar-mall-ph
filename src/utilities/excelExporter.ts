/**
 * UTILITY: ExcelExporter
 * VERSION: V1.0.0
 * DESCRIPTION: 通用工业级导出引擎，支持深度路径解析与关系对象自动提取。
 */
import * as XLSX from 'xlsx';

export interface ExportMapping {
    header: string;
    path: string;
    // 转换函数：处理枚举值转换、格式化日期或金额
    transform?: (val: any) => string | number;
}

/**
 * 深度解析对象路径 (例如: "paymentAudit.redZone.auditResult")
 */
const getValueByPath = (obj: any, path: string) => {
    return path.split('.').reduce((acc, part) => {
        const value = acc && acc[part] !== undefined ? acc[part] : undefined;
        // 自动处理 Payload 关系字段：如果是对象则取其 title/name/id
        if (value && typeof value === 'object' && !Array.isArray(value)) {
            return value.title || value.name || value.label || value.id || value;
        }
        return value;
    }, obj);
};

export const exportToExcel = (
    data: any | any[],
    mappings: ExportMapping[],
    fileName: string,
    isCollection: boolean = false // 是否是数组展平模式
) => {
    const sourceData = Array.isArray(data) ? data : [data];
    const rows: any[] = [];

    sourceData.forEach((item) => {
        const row: any = {};
        mappings.forEach((m) => {
            let rawValue = getValueByPath(item, m.path);
            row[m.header] = m.transform ? m.transform(rawValue) : (rawValue ?? '-');
        });
        rows.push(row);
    });

    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Data');
    XLSX.writeFile(workbook, `${fileName}_${new Date().getTime()}.xlsx`);
};