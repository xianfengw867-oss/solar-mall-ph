import { mongooseAdapter } from '@payloadcms/db-mongodb'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'
import { zh } from '@payloadcms/translations/languages/zh'

// 基础集合 (Collections)
import { Roles } from './collections/Roles'
import { Users } from './collections/Users'
import { Media } from './collections/Media'
import { Products } from './collections/Products'
import { Brands } from './collections/Brands'
import { Categories } from './collections/Categories'
import { Specs } from './collections/Specs'
import { Orders } from './collections/Orders'

// UMM 核心集合
import { Customers } from './collections/Customers'
import { CreditLogs } from './collections/CreditLogs'
import { CommissionLogs } from './collections/CommissionLogs'
import { ProposedSchemes } from './collections/ProposedSchemes'
import { ActivePlants } from './collections/ActivePlants'

// ERP 核心集合
import { Warehouses } from './collections/erp/Warehouses'
import { InventoryLogs } from './collections/erp/InventoryLogs'
import { Shipments } from './collections/erp/Shipments'
import { WarehouseTransfers } from './collections/erp/WarehouseTransfers'
import { Areas } from './collections/Areas'

// 引入全局配置
import { Settings } from './globals/Settings'

/**
 * GSMP 增强：引入自定义 Endpoint 处理函数
 * VERSION: V589 (Dual-Endpoint Integration)
 */
import { lockOccupancyHandler } from './endpoints/lockOccupancy'
import { cleanOccupancyHandler } from './endpoints/cleanOccupancy' // 注入清道夫
import { stockDashboardEndpoint } from './endpoints/stock-dashboard';

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  i18n: {
    supportedLanguages: { zh },
  },
  admin: {
    user: Users.slug,
    meta: {
      titleSuffix: '- SolarMall PH',
    },
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  localization: {
    locales: [
      { label: 'English', code: 'en' },
      { label: 'Filipino', code: 'fil' },
    ],
    defaultLocale: 'en',
    fallback: true,
  },
  /**
   * VERSION: V589 核心增强 - 注册双重防超卖路由
   */
  endpoints: [
    {
      path: '/inventory/lock-occupancy',
      method: 'post',
      handler: lockOccupancyHandler,
    },
    {
      path: '/inventory/clean-expired-occupancy',
      method: 'get',
      handler: cleanOccupancyHandler,
    },
    stockDashboardEndpoint,
  ],
  collections: [
    // UMM Collections
    Customers,
    CreditLogs,
    CommissionLogs,
    ProposedSchemes,
    ActivePlants,
    // Core Collections
    Roles,
    Users,
    Media,
    Brands,
    Categories,
    Products,
    Specs,
    Areas,
    // ERP Collections
    Warehouses,
    WarehouseTransfers,
    InventoryLogs,
    Orders,
    Shipments
  ],
  globals: [Settings],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || 'YOUR_SECRET_HERE',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: mongooseAdapter({
    url: (process.env.DATABASE_URL || process.env.DATABASE_URI) as string,
  }),
  sharp,
})
