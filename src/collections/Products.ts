import { CollectionConfig } from 'payload';

import { COLLECTION_SLUG_PRODUCTS, COLLECTION_SLUG_CATEGORIES, COLLECTION_SLUG_BRANDS, COLLECTION_SLUG_MEDIA, COLLECTION_SLUG_SPECS_LIBRARY, COLLECTION_SLUG_INVENTORY_LOGS } from '../constants/slugs';

const formatSlug = (val: string): string =>
  val.replace(/ /g, '-').replace(/[^\w-]+/g, '').toLowerCase();

/**
 * COLLECTION: Products
 * VERSION: V2026.4 (Semantic Bridge Edition)
 * 核心增强 (对齐前端 V502/V466)：
 * 1. 在 afterRead 中新增 ats 与 allowBackorder 语义映射，填补前后端认知断层。
 * 2. 扩容 reservedLock 的计算范围，纳入 TEMP_OCCUPANCY (临时占位锁) 支持。
 * 3. 增强容错机制，确保计算失败时输出安全的 ats = 0 熔断值。
 */

export const Products: CollectionConfig = {
  slug: COLLECTION_SLUG_PRODUCTS,
  access: { read: () => true },
  admin: {
    useAsTitle: 'model',
    defaultColumns: ['model', 'brand', 'expectedArrival', 'status'],
    group: '内容管理',
  },
  hooks: {
    afterRead: [
      async ({ doc }) => {
        // V2026.5: 注入 displayName 虚拟字段
        doc.displayName = doc.model || doc.name;
        
        // 依据《ERP 数据字典 V1.1》与“计算主权”原则，
        // 读取端（afterRead）严禁执行任何动态计算。
        // 所有库存值必须直接来自写入端生成的快照字段。
        doc.ats = doc.ats_snapshot ?? 0;
        doc.onHand = doc.onhand_snapshot ?? 0;
        doc.allowBackorder = Boolean(doc.isAllowBackorder);

        return doc;
      },
    ],
    beforeChange: [
      async ({ data, req, operation }) => {
        if (!data.slug && data.model) data.slug = formatSlug(data.model);
        const settings = await req.payload.findGlobal({ slug: 'settings' });

        let catDefaults = { margin: 0, discount: 8, retailMarkup: 30, warranty: 'Standard Warranty' };
        if (data.category) {
          const catDoc = await req.payload.findByID({
            collection: COLLECTION_SLUG_CATEGORIES,
            id: typeof data.category === 'object' ? (data.category as any).id : data.category,
            depth: 0,
          });
          if (catDoc) {
            const defaults = (catDoc as any).categoryDefaults;
            catDefaults.margin = defaults ?.defaultProfitMargin ?? 0;
            catDefaults.discount = defaults ?.defaultSourcingDiscount ?? 8;
            catDefaults.retailMarkup = defaults ?.defaultRetailMarkup ?? 30;
            catDefaults.warranty = defaults ?.defaultWarranty || catDefaults.warranty;
          }
        }

        if (!data.pricingCalculator) data.pricingCalculator = {};
        if (operation === 'create') {
          data.pricingCalculator.exchangeRate = data.pricingCalculator.exchangeRate || (settings as any).exchangeRate || 8.0;
        }

        if (data.pricingCalculator.profitMargin === undefined || data.pricingCalculator.profitMargin === null) {
          data.pricingCalculator.profitMargin = catDefaults.margin;
        }
        if (data.retailMarkup === undefined || data.retailMarkup === null) {
          data.retailMarkup = catDefaults.retailMarkup;
        }
        if (data.sourcingDiscount === undefined || data.sourcingDiscount === null) {
          data.sourcingDiscount = catDefaults.discount;
        }
        if (!data.warranty) {
          data.warranty = catDefaults.warranty;
        }

        const cost = data.pricingCalculator ?.costRMB || 0;
        const rate = data.pricingCalculator ?.exchangeRate || 8.0;
        const margin = (data.pricingCalculator ?.profitMargin || 0) / 100;
        const suggested = Math.round(cost * rate * (1 + margin));

        data.pricingCalculator.suggestedPrice = suggested;
        data.priceWarning = (data.price || 0) < suggested;

        if (data.price) {
          data.retailPrice = Math.round(data.price * (1 + (data.retailMarkup / 100)));
          data.priceSourcing = Math.round(data.price * (1 - (data.sourcingDiscount / 100)));
        }

        return data;
      },
    ],
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: '核心信息',
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'model', type: 'text', required: true, label: '规格型号', admin: { width: '50%' } },
                {
                  name: 'slug',
                  type: 'text',
                  unique: true,
                  label: 'URL 别名 (Slug)',
                  admin: { width: '50%', description: '基于型号自动生成' }
                },
              ],
            },
            { name: 'name', type: 'text', required: true, label: '展示全称', localized: true },
            {
              type: 'row',
              fields: [
                { name: 'brand', type: 'relationship', relationTo: COLLECTION_SLUG_BRANDS, required: true, label: '品牌' },
                { name: 'category', type: 'relationship', relationTo: COLLECTION_SLUG_CATEGORIES, required: true, label: '分类' },
              ],
            },
            {
              name: 'images',
              type: 'array',
              label: '产品图库',
              fields: [
                { name: 'image', type: 'upload', relationTo: COLLECTION_SLUG_MEDIA, required: true, label: '选择图片' },
              ],
            },
          ],
        },
        {
          label: '价格与配置 (ERP)',
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'expectedArrival',
                  type: 'text',
                  label: '预期到货时间 (Expected Arrival)',
                  admin: { width: '50%', description: '当库存为 0 时展示给前端。' }
                },
                {
                  name: 'isAllowBackorder',
                  type: 'checkbox',
                  label: '允许无货下单 (Allow Backorder)',
                  defaultValue: false,
                  admin: { width: '50%', description: '🔴 开启后将绕过库存校验逻辑。' }
                }
              ]
            },
            {
              type: 'group',
              name: 'pricingCalculator',
              label: '成本核算流水线',
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'costRMB', type: 'number', label: '成本 (RMB)', admin: { width: '25%' } },
                    { name: 'exchangeRate', type: 'number', label: '汇率', admin: { width: '25%' } },
                    { name: 'profitMargin', type: 'number', label: '期望利润率 (%)', admin: { width: '25%' } },
                    { name: 'suggestedPrice', type: 'number', label: '自动建议价', admin: { width: '25%', readOnly: true } },
                  ],
                },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'price', type: 'number', label: '现货销售价 (₱)', required: true, admin: { width: '34%' } },
                { name: 'retailMarkup', type: 'number', label: '零售加价率 (%)', admin: { width: '33%' } },
                { name: 'retailPrice', type: 'number', label: '零售参考价 (₱)', admin: { width: '33%', readOnly: true } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'depositRate', type: 'number', label: '定金比例 (%)', admin: { width: '25%' } },
                { name: 'sourcingDiscount', type: 'number', label: '代采让利折扣 (%)', admin: { width: '25%' } },
                { name: 'priceSourcing', type: 'number', label: '代采最终价 (₱)', admin: { width: '25%', readOnly: true } },
                { name: 'sourcingCycle', type: 'text', label: '代采运输周期', defaultValue: '25-35 Days', admin: { width: '25%' } },
              ],
            },
          ],
        },
        {
          label: '技术规格',
          fields: [
            {
              name: 'specs',
              type: 'array',
              label: '参数配置',
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'specLabel', type: 'relationship', relationTo: COLLECTION_SLUG_SPECS_LIBRARY, label: '参数名' },
                    { name: 'value', type: 'text', label: '参数值', localized: true },
                  ],
                },
              ],
            },
            { name: 'description', type: 'textarea', label: '产品文字描述', localized: true },
          ],
        },
        {
          label: 'ERP 库存流水',
          fields: [
            {
              name: 'stockDashboardUI',
              type: 'ui',
              admin: {
                // @ts-ignore
                // components: { Field: StockDashboard }
              }
            },
            {
              name: 'inventoryHistory',
              type: 'join',
              collection: COLLECTION_SLUG_INVENTORY_LOGS,
              on: 'product',
              label: '该产品的所有库存流水记录',
              admin: { description: '系统自动从 Inventory Logs 集合中提取与本产品相关的所有增量记录。' }
            }
          ]
        }
      ],
    },
    {
      name: 'status',
      type: 'select',
      label: '上架状态',
      defaultValue: 'published',
      options: [{ label: '草稿', value: 'draft' }, { label: '已上架', value: 'published' }],
      admin: { position: 'sidebar' },
    },
    {
      name: 'priority',
      type: 'select',
      label: '排序优先级',
      defaultValue: '2',
      options: [
        { label: 'P1: 明星款', value: '1' },
        { label: 'P2: 标准款', value: '2' },
        { label: 'P3: 配件款', value: '3' },
      ],
      admin: { position: 'sidebar' },
    },
    { name: 'isHot', type: 'checkbox', label: '首页 HOT 推荐', defaultValue: false, admin: { position: 'sidebar' } },
    { name: 'warranty', type: 'text', label: '质保条款', localized: true, admin: { position: 'sidebar' } },
    { name: 'priceWarning', type: 'checkbox', label: '⚠️ 亏损风险预警', admin: { readOnly: true, position: 'sidebar' } },
    // DEPRECATED: The fields 'totalATS', 'onHand', and 'warehouseStock' were removed as part of the
    // "Computational Sovereignty" audit. All inventory calculations are now performed on the write-side
    // and stored in snapshot fields (ats_snapshot, onhand_snapshot) according to the ERP Data Dictionary V1.1.
    {
      name: 'ats',
      type: 'number',
      virtual: true,
      label: '前端可用库存 (对齐)',
      admin: { hidden: true } // 此字段专为 API 输出，其值源于 ats_snapshot
    },
    {
      name: 'onHand',
      type: 'number',
      virtual: true,
      label: '物理在库 (On-Hand)',
      admin: { hidden: true } // 此字段专为 API 输出，其值源于 onhand_snapshot
    },
    {
      name: 'ats_snapshot',
      type: 'number',
      defaultValue: 0,
      admin: { readOnly: true, position: 'sidebar' },
    },
    {
      name: 'onhand_snapshot',
      type: 'number',
      defaultValue: 0,
      admin: { readOnly: true, position: 'sidebar' },
    },
    {
      name: 'displayName',
      type: 'text',
      virtual: true,
      admin: { hidden: true },
    }
  ],
};



