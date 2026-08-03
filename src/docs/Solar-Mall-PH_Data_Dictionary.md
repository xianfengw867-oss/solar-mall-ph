
# 📘 GSMP ERP & UMM 全量字段真理字典 (V1.2)
> **状态**: Sprint 1 架构纠偏版
> **效力**: 所有模块开发必须严格对照本表。

---

## 第一部分：ERP 核心定义

### 1.1. 核心集合 (Collections)

#### 📦 Products (产品集合)
- **model**: 型号（SKU 视觉标识，优先显示）
- **displayName**: [虚拟字段] `model || name`
- **ats_snapshot**: [投影字段] 可用库存快照
- **onhand_snapshot**: [投影字段] 物理在库快照

#### 🏷️ Categories (产品分类)

#### ™️ Brands (品牌)

#### 📚 SpecsLibrary (规格库)

#### 📜 InventoryLogs (账目流水 - 唯一真理源)
- **changeType**: 变动类型
- **quantity**: 变动数量 (正/负)
- **transferID**: 关联的调拨单号
- **operator**: 关联操作员 (relationTo: `users`)

#### 🚚 WarehouseTransfers (仓库调拨单)
- **transferNumber**: 调拨单号
- **fromWarehouse / toWarehouse**: 起止仓
- **status**: 状态 (`draft`, `completed`)
- **operator**: 操作员 (relationTo: `users`)

### 1.2. 核心 Workflow 约束
1.  **隔离墙原则**: `SOURCING_INBOUND` 流水严禁参与 `ats_snapshot` 计算。
2.  **身份隧道原则**: 任何 `InventoryLogs` 必须包含 `operator`。
3.  **权限拦截**: 非 `rootAdmin` 用户严禁操作虚拟仓。

---

## 第二部分：UMM (用户管理模块) 核心定义

### 2.1. 核心身份集合

#### 👤 `Users` (后台管理员)
- **定位**: 系统后台管理人员，如运营、财务、管理员。**严禁**包含任何前端业务客户。
- **核心字段**:
    - `email`: 邮箱
    - `name`: 姓名
    - `roles`: 后台权限角色 (relationTo: `roles`)
    - `rootAdmin`: 超级管理员标识

#### 🎭 Roles (后台角色)

#### ⭐ `Customers` (业务客户)
- **定位**: UMM 模块的核心，所有前端注册用户，包含四大业务角色。
- **核心字段**:

| 字段名                  | 类型                 | 描述                                                           | 备注                                          |
|-------------------------|----------------------|----------------------------------------------------------------|-----------------------------------------------|
| `email`                 | `Email`              | 客户登录邮箱                                                   | `auth: true`                                  |
| `phoneNumber`           | `Text`               | 客户手机号                                                     |                                               |
| `role`                  | `Select` (Enum)      | 客户的业务角色                                                 | `END_USER`, `CHANNEL_PARTNER`, `DEALER`, `SALES_REP` |
| `currentPoints`         | `Number`             | **[V2]** Current Points Balance (Kasalukuyang Puntos)          | Default: 0, Cannot be negative.               |
| `totalEarnedPoints`     | `Number`             | **[V2]** Total Earned Points (Kabuuang Nakamit na Puntos)        | Accumulates all points earned.                |
| `pointsLevel`           | `Select`             | **[V2]** Points Level (Antas ng Puntos)                        | Options: `regular`, `silver`, `gold`          |
| `pointsExpiryDate`      | `Date`               | **[V2]** Points Expiry Date (Petsa ng Pag-expire ng Puntos)    | Defaults to the end of the current year.      |
| `commission_snapshot`   | `Number`             | **[A类]** 客户当前未结算佣金快照                               | 由 `CommissionLogs` 异步投影更新, Admin ReadOnly |
| `address`               | `Relationship`       | 客户地址                                                       | `relationTo: 'areas'`                         |
| `company_tax_id`        | `Text`               | **[B类]** (CHANNEL_PARTNER) 公司税号                           | `admin.condition: role === 'CHANNEL_PARTNER'` |
| `tier_level`            | `Select`             | **[B类]** (CHANNEL_PARTNER) 渠道等级                           | `admin.condition: role === 'CHANNEL_PARTNER'` |
| `assigned_sales_id`     | `Relationship`       | **[B类]** (CHANNEL_PARTNER) 分配的销售代表                     | `relationTo: 'users'`, `admin.condition: role === 'CHANNEL_PARTNER'` |
| `...`                   | `...`                | *其他角色专属字段*                                             |                                               |

#### 🌍 Areas (区域)

### 2.2. 资产账本 (Ledger Models)

#### 🪙 `CreditLogs` (积分流水)
- **关联**: `customer` (relationTo: `customers`)

| 字段名              | 类型            | 描述                                                                | 备注                                                                  |
|---------------------|-----------------|---------------------------------------------------------------------|-----------------------------------------------------------------------|
| `customer`          | `Relationship`  | Associated Customer (Kaugnay na Customer)                           |                                                                       |
| `changeAmount`      | `Number`        | Points Change Amount (Halaga ng Pagbabago ng Puntos)                | Positive for earning, negative for spending.                          |
| `balanceAfter`      | `Number`        | Points Balance After Change (Balanse ng Puntos pagkatapos ng Pagbabago) | Snapshot of the customer's total points after this transaction.       |
| `pointsType`        | `Select` (Enum) | **[V2]** Type of Point Transaction (Uri ng Transaksyon ng Puntos)   | `order_reward`, `signup`, `referral`, `manual_adjustment`, `redemption` |
| `orderId`           | `Relationship`  | **[V2]** Related Order (Kaugnay na Order)                           | `relationTo: 'orders'`                                                |
| `reason`            | `Text`          | Reason for Change (Dahilan ng Pagbabago)                            |                                                                       |
| `operator`          | `Relationship`  | Operator (Operator)                                                 | `relationTo: 'users'`                                                 |

#### 🛒 Orders (订单)

#### � `CommissionLogs` (佣金流水)
- **关联**: `customer` (relationTo: `customers`, filter: `role === 'SALES_REP'`)

| 字段名              | 类型            | 描述                                      |
|---------------------|-----------------|-------------------------------------------|
| `customer`          | `Relationship`  | 关联的销售代表                            |
| `changeAmount`      | `Number`        | 变动佣金数量 (正/负)                      |
| `balanceAfter`      | `Number`        | 本次变动后的佣金余额快照                  |
| `changeType`        | `Select` (Enum) | 流水类型 (`ACCRUAL`, `WITHDRAWAL`...)     |
| `reason`            | `Text`          | 变动原因                                  |
| `operator`          | `Relationship`  | 操作员 (`relationTo: 'users'`)            |
| `relatedOrder`      | `Relationship`  | 关联的订单 (`relationTo: 'orders'`)       |

### 2.3. 电站与方案 (Plant & Scheme Models)

#### 🏗️ `ProposedSchemes` (临时方案)
- **关联**: `customer` (relationTo: `customers`, optional)

#### 🏭 `ActivePlants` (实体电站)
- **关联**: `customer` (relationTo: `customers`)

#### 📸 Media (媒体)

---

## 第三部分：光伏电站生成器 (Generator Module)
> **定位**: 此部分定义了在后端环境封锁期间，前端用于闭环开发的模拟数据结构，以及 Phase 3 新增的后端 API 接口。

### 3.1. API Endpoints

#### `GET /api/generator/config`
- **说明**: 获取生成器的全局配置，如安装费率。
- **输出**: `InstallationFeeConfig`

```json
{
  "baseFee": 10000,
  "feePerPanel": 4500,
  "extraFees": []
}
```

#### `POST /api/generator/calculate`
- **说明**: 根据用户输入计算光伏方案，核心计算引擎。
- **输入**: `GeneratorUserInput`
- **输出**: `{ success: true, data: GeneratorDerivedState, tempSchemeId?: string }`

#### `POST /api/generator/save`
- **说明**: 保存用户生成的方案。必须在已登录状态下调用。
- **输入**: `{ tempSchemeId?: string, input: GeneratorUserInput, result: GeneratorDerivedState }`
- **核心逻辑**: 
  1. 校验 `req.user` 是否存在。
  2. 将 `input` 和 `result` 组合成 `ProposedSchemes` 集合所需的数据格式。
  3. 调用 `req.payload.create({ collection: 'proposed-schemes', ... })` 保存数据，并关联 `customer` ID。

---

### 3.2. `MockProposedScheme` (模拟方案)

| 字段名 | 类型 | 说明 |
|---|---|---|
| `id` | `string` | 唯一标识符 |
| `name`| `string` | 方案名称, e.g., "Proposal for Cebu" |
| `status` | `"draft" \| "saved" \| "ordered"` | 方案状态，强制对齐 |
| `customer` | `string` | 关联的客户ID |
| `scenario`| `"RESIDENTIAL" \| "COMMERCIAL"` | 应用场景 |
| `region` | `string` | 所在地区，强制对齐 |
| `roofArea` | `number` | (可选) 屋顶面积 |
| `avgBill`| `number` | 月均电费 |
| `system` | `object` | 系统配置详情 (见下) |
| `financials` | `object` | 财务分析详情 (见下) |
| `billOfMaterials`| `Array` | 物料清单 (BOM) |
| `createdAt` | `string` | 创建时间戳 |

### 3.3. `MockProduct` (模拟产品)

| 字段名 | 类型 | 说明 |
|---|---|---|
| `id` | `string` | 唯一标识符 |
| `sku` | `string` | 产品SKU |
| `name` | `string` | 产品名称 |
| `category` | `string` | 产品分类 |
| `specifications` | `Record<string, string \| number>` | 产品规格 |
| `sourcingPrice` | `number` | **代采价**，强制对齐 |
| `currency` | `"PHP"` | 货币单位 |

### 3.4. `BOMItem` (物料清单项)

| 字段名 | 类型 | 说明 |
|---|---|---|
| `product`| `MockProduct` | 关联的模拟产品 |
| `quantity` | `number` | 数量 |
| `subtotal` | `number` | 小计金额 |

### 3.5. `GeneratorUserInput` (生成器用户输入)

| 字段名 | 类型 | 说明 |
|---|---|---|
| `step` | `number` | 当前所处的步骤 |
| `scenario` | `"RESIDENTIAL" \| "COMMERCIAL"` | 应用场景 |
| `region` | `string` | 用户选择的地区 |
| `avgMonthlyBill`| `number` | 用户输入的月均电费 |
| `useLoadEstimator`| `boolean` | 是否启用智能估算模式 |
| `selectedAppliances`| `Record<string, number>` | 智能估算模式下选择的电器 |
| `dailyConsumptionKWh`| `number` | 日均用电量 |
| `peakLoadKW` | `number` | 峰值负载 |
| `autonomyDays` | `number` | 电池自持天数 |
| `systemType` | `"GRID_TIED" \| "HYBRID" \| "OFF_GRID"` | [新增] 系统类型 |
| `dailyEVCharge` | `number` | [新增] 每日电动汽车充电量 (kWh) |
| `numChargers` | `number` | [新增] 电动汽车充电器数量 |
| `isSchemeGenerated`| `boolean`| 是否已生成方案 |

### 3.6. `GeneratorDerivedState` (生成器派生状态)

| 字段名 | 类型 | 说明 |
|---|---|---|
| `pvCapacityKWp` | `number` | [计算] 光伏系统装机容量 (kWp) |
| `numberOfPanels` | `number` | [计算] 所需光伏板数量 |
| `batteryCapacityKWh`|`number`| [计算] 电池储能容量 (kWh) |
| `inverterCapacityKW`| `number`| [计算] 逆变器建议容量 (kW) |
| `annualProductionKWh`|`number`| [计算] 预估年发电量 (kWh) |
| `annualSavingsPHP`| `number`| [计算] 预估年节省电费 (PHP) |
| `paybackYears`| `number \| null` | [计算] 投资回收期 (年) |
| `lcoe`| `number \| null` | [计算] 度电成本 (PHP/kWh) |
| `mainMaterials`| `BOMItem[]` | [计算] 主材清单 |
| `auxiliaryPackage`| `BOMItem \| null` | [计算] 辅材包 |
| `installationFee`| `FeeItem` | [计算] 安装费 |
| `materialsSubtotal`| `number` | [计算] 材料费小计 |
| `totalSystemCost`| `number` | [计算] 系统总成本 |
| `isCalculating`| `boolean`| 是否正在计算 |
| `error`| `string \| null` | 错误信息 |

### 3.7. Core Utils

#### `calculateSolarScheme()`
- **文件**: `src/utils/solar-calculator.ts`
- **说明**: 核心计算函数，根据用户输入和配置计算出完整的电站方案。
- **输入**: 
  1. `userInput: GeneratorUserInput`
  2. `feeConfig: { baseFee: number, feePerPanel: number }` - 从 `/api/generator/config` 获取的安装费配置。
- **输出**: `GeneratorDerivedState`

---

## 第四部分: UI 服务 (UI Services)
> **定位**: 定义全局共享的、与具体业务逻辑解耦的纯UI服务，如上下文(Context)、Hooks等。

### 4.1. `ToastContext`
- **文件**: `src/context/ToastContext.tsx`
- **目的**: 提供一个全局的、非阻塞性的消息通知系统，替代 `alert()`。
- **核心API**:
  - `ToastProvider`: 包裹在应用顶层，用于提供服務。
  - `useToast()`: Hook，返回一个包含 `addToast(message, type)` 函数的对象。
    - `message`: `string` - 要显示的消息。
    - `type`: `"success" | "error" | "info"` - 消息类型，决定了颜色和图标。

### 4.2. `ModalContext`
- **文件**: `src/context/ModalContext.tsx`
- **目的**: 提供一个全局的模态框/浮窗管理系统。
- **核心API**:
  - `ModalProvider`: 包裹在应用顶层，用于渲染模态框容器。
  - `useModal()`: Hook，返回一个包含 `openModal(content)` 和 `closeModal()` 函数的对象。
    - `openModal(content: React.ReactNode)`: 打开模态框并渲染传入的任意React组件作为其内容。
    - `closeModal()`: 关闭当前打开的模态框。

### 4.3. `useMallProductSelector` Hook
- **文件**: `src/hooks/useMallProductSelector.ts`
- **目的**: 封装打开“商城产品选择器”模态框的逻辑，专用于物料替换场景。
- **补充**: `module` prop 默认为 `'mall'`。
- **核心API**:
  - `useMallProductSelector()`: Hook，返回一个包含 `openSelector(options)` 函数的对象。
  - `openSelector(options)`: 打开产品选择模态框。
    - `options.category`: `string` - 用于筛选显示的产品类别。
    - `options.onSelect`: `(product: MockProduct) => void` - 当用户在模态框中选择一个产品后被调用的回调函数。

### 4.4. `AuthContext`
- **文件**: `src/context/AuthContext.tsx`
- **目的**: 提供一个全局的、可复用的模拟认证系统。
- **核心API**:
  - `AuthProvider`: 包裹在应用顶层，提供服务。
  - `useAuth()`: Hook，返回一个包含以下内容的对象：
    - `isLoggedIn: boolean`: 当前用户是否已登录。
    - `user: object | null`: 模拟的用户对象。
    - `openLoginModal()`: 打开全局登录模态框的函数。

---

## 第五部分：新集合与页面 (New Collections & Pages)

### 5.1. `SiteSurvey` (现场勘察预约)
- **定位**: 用于收集潜在客户的现场勘察预约信息。

| 字段名 | 类型 | 说明 |
|---|---|---|
| `name` | `string` | 客户姓名 |
| `contactMethod` | `"whatsapp" \| "phone" \| "viber"` | 首选联系方式 |
| `phoneNumber` | `string` | 电话号码 |
| `address` | `string` | 详细地址 |
| `googleMapsLink` | `string` | (可选) Google Maps链接或经纬度 |
| `preferredDate` | `Date` | 期望勘察日期 |
| `preferredTime` | `"morning" \| "afternoon"` | 期望勘察时间段 |
| `status` | `"pending" \| "scheduled" \| "completed"` | 预约状态 |

---

## 本次修复 zustand 依赖，无字段变更
