/**
 * ERP 业务域全局常量
 * 严格对齐 Solar-Mall-PH_Data_Dictionary (V007-FINAL)
 */

// 库存变动类型 (Inventory Change Types)
export const INVENTORY_CHANGE_TYPES = {
    SOURCING_INBOUND: 'SOURCING_INBOUND', // 代采入库 (关联 VIRTUAL 仓时强制隔离)
    ADJUSTMENT: 'ADJUSTMENT',             // 常规调整
    ORDER_LOCK: 'ORDER_LOCK',             // 订单锁定
    SHIPPED_OUT: 'SHIPPED_OUT',           // 发货出库
} as const;

// 仓库类型 (Warehouse Types)
export const WAREHOUSE_TYPES = {
    INTERNAL: 'INTERNAL', // 内部实仓
    VIRTUAL: 'VIRTUAL',   // 虚拟代采仓 (触发权限红线与库存隔离)
    EXTERNAL: 'EXTERNAL', // 外部三方仓
} as const;

// 调拨单与发货单状态 (Document Status)
export const DOCUMENT_STATUS = {
    DRAFT: 'draft',         // 草稿
    COMPLETED: 'completed', // 已完成/已入库 (状态切换驱动流水)
    PENDING: 'pending',     // 待处理
} as const;

// 采购与发货模式 (Purchase / Shipment Modes)
export const MODES = {
    READY_STOCK: 'READY_STOCK', // 现货直发
    SOURCING: 'SOURCING',       // 代采模式
} as const;