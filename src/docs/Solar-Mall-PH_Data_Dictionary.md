# 📘 GSMP ERP 全量字段真理字典 (V1.1 - 深度合并版)
> **状态**：第一、二阶段审计对齐版 (融合 V007-FINAL 逻辑)
> **效力**：所有调拨逻辑、库存变更及 UI 引用必须严格对照本表。

## 1. 核心集合 (Collections)

### 📦 Products (产品集合)
- **model**: 型号（SKU 视觉标识，优先显示）
- **displayName**: [虚拟字段] `model || name`
- **ats_snapshot**: [投影字段] 可用库存快照 (Admin ReadOnly)。对应 V007 中的 "非隔离现货总数"。
- **onhand_snapshot**: [投影字段] 物理在库快照 (Admin ReadOnly)。
- **images**: 数组 `[{ image: Media }]` (访问需带可选链 `?.`)

### 📜 InventoryLogs (账目流水 - 唯一真理源)
- **changeType**: 变动类型。**[新增隔离逻辑]**：若涉及 VIRTUAL 仓，标记为 `SOURCING_INBOUND`。
- **quantity**: 变动数量 (调出为负，调入为正)。
- **transferID**: 关联的调拨单号 (`transferNumber`)，用于溯源。
- **operator**: 关联操作员。由业务单据通过“身份隧道”强制注入。

### 🚚 WarehouseTransfers (仓库调拨单 - 新增)
- **transferNumber**: 格式 `TR-YYYYMMDD-Random` (只读)。
- **fromWarehouse / toWarehouse**: 调拨起止仓。
- **status**: `draft` (草稿), `completed` (已入库)。**状态切换触发两条对冲流水**。
- **operator**: 强制锁定为当前登录 User。

### 👤 Users (用户与权限)
- **rootAdmin**: [Boolean] 超级管理员标识。**[红线]**：涉及虚拟仓调拨完成的唯一授权者。

---

## 2. 核心 Workflow 约束 (Logic Anchors)
1. **隔离墙原则**：凡是标记为 `SOURCING_INBOUND` 的流水，严禁参与 `ats_snapshot` 的计算。
2. **身份隧道原则**：任何 `InventoryLogs` 必须包含 `operator`，严禁产生“无主流水”。
3. **权限拦截**：非 `rootAdmin` 用户在 `WarehouseTransfers` 涉及虚拟仓时，系统必须在 `beforeValidate` 阶段抛出错误。