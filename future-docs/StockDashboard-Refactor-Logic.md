# StockDashboard.tsx 重构计算逻辑报告 (V2)

**版本**: 2.0
**日期**: 2026-04-18
**作者**: Cline (AI Engineer)

---

## 1. 摘要

本报告根据第二轮重构指令进行更新，旨在为 `StockDashboard.tsx` 组件提供符合最新业务需求的计算逻辑。核心变更是将“代采”指标重新定义为“缺口”，并将UI从全局总览重构成“分仓矩阵”。

## 2. V2 指标计算算法

### 全局指标

#### 指标 1: 代采缺口 (Sourcing Shortage)
此指标代表当前系统对客户的“欠货”总量，是关键的采购驱动指标。

- **定义**: 统计所有已确认订单中，需要为客户代采（但尚未交付）的商品总数。
- **计算公式**: `SUM(OrderItems.quantity)`
- **数据源**: `orders` collection。
- **筛选条件**: `Orders.status` === `confirmed` AND `OrderItems.purchaseMode` === `SOURCING`。
- **实现**: 由 `/api/stock-dashboard` 后端端点通过查询 `orders` 集合进行计算。

### 分仓指标 (Warehouse Matrix)

以下指标均按仓库维度进行聚合计算，数据源为 `inventory-logs` 集合，不再依赖 `products` 集合上的全局快照。

#### 指标 2: 物理库存 (Physical)
- **定义**: 指定仓库内实际存在的物理商品总和。
- **计算公式**: `SUM(InventoryLogs.quantity)` for a given `warehouse`.
- **影响该指标的 `changeType`**:
  - `INVENTORY_IN` (+)
  - `SOURCING_IN` (+)
  - `RETURN_RESTOCK` (+)
  - `ADJUSTMENT` (+/-)
  - `LOSS` (-)
  - `SHIPPED_OUT` (-)

#### 指标 3: 可用库存 (ATS - Available to Sell)
- **定义**: 指定仓库内当前可以自由销售的商品总和。
- **计算公式**: `SUM(InventoryLogs.quantity)` for a given `warehouse`.
- **影响该指标的 `changeType`**:
  - `INVENTORY_IN` (+)
  - `RETURN_RESTOCK` (+)
  - `ADJUSTMENT` (+/-)
  - `LOSS` (-)
  - `SHIPPED_OUT` (where `purchaseMode` is `READY_STOCK`) (-)
  - `ORDER_LOCK` (-)
  - `ORDER_UNLOCK` (+)
  - `TEMP_OCCUPANCY` (-)
  - `TEMP_RELEASE` (+)

#### 指标 4: 已锁定库存 (Locked)
- **定义**: 指定仓库内因订单或临时操作被占用，物理在库但不可销售的商品总和。
- **计算公式**: `Warehouse.Physical - Warehouse.ATS`
- **描述**: 这是最稳妥的计算方式。通过从仓库的总物理库存中减去可销售库存，即可得出所有被“锁定”的库存量，无需关心具体的锁定类型（是订单锁还是临时占用）。

## 3. 实现概览

- **后端 (`/api/stock-dashboard`)**: 端点逻辑已完全重构。
  1.  获取所有仓库列表。
  2.  循环遍历每个仓库，通过查询该仓库的所有 `inventory-logs` 记录，根据上述算法实时计算出 `Physical` 和 `ATS`，进而推导出 `Locked`。
  3.  独立计算全局的 `Sourcing Shortage` 指标。
  4.  返回包含 `sourcingShortage` 和 `warehouseStats` 数组的JSON对象。

- **前端 (`StockDashboard.tsx`)**: UI已完全重构。
  1.  顶部显著位置展示“代采缺口”指标。
  2.  下方是一个“分仓库存矩阵”表格，每一行代表一个仓库，列分别为 `Physical`, `Locked`, `ATS`。
  3.  表格底部有“系统总计”行，对所有仓库的指标进行加总。

---

**状态**: 第二轮重构已根据此 V2 逻辑完成。
