import { GlobalConfig } from 'payload'
import { COLLECTION_SLUG_PRODUCTS, COLLECTION_SLUG_MEDIA, COLLECTION_SLUG_CATEGORIES, COLLECTION_SLUG_BRANDS } from '../constants/slugs';

/**
 * GLOBAL: Settings
 * VERSION: 489 (Advanced Navigation Edition)
 * DESCRIPTION: 在 V488 基础上升级了抽屉菜单逻辑。
 * 1. 增强：图标由手动输入改为针对性预设下拉框。
 * 2. 增强：支持次级菜单 (subItems) 嵌套。
 * 3. 增强：支持高亮项自定义描述文字。
 * 保持：自动化定价 Hooks、所有支付网关、首页排序逻辑。
 */

export const Settings: GlobalConfig = {
    slug: 'settings',
    access: { read: () => true },
    admin: {
        group: '全局管理',
    },
    hooks: {
        afterChange: [
            async ({ doc, req }) => {
                const products = await req.payload.find({
                    collection: COLLECTION_SLUG_PRODUCTS,
                    limit: 1000,
                    depth: 1,
                });

                await Promise.all(
                    products.docs.map((product: any) => {
                        const cost = product.pricingCalculator ?.costRMB || 0;
                        const rate = doc.exchangeRate;

                        const catMargin = product.category ?.categoryDefaults ?.defaultProfitMargin || 0;
                        const currentMargin = product.pricingCalculator ?.profitMargin ?? catMargin;

                        const newSuggested = Math.round(cost * rate * (1 + currentMargin / 100));

                        return req.payload.update({
                             collection: COLLECTION_SLUG_PRODUCTS,
                            id: product.id,
                            data: {
                                pricingCalculator: {
                                    ...product.pricingCalculator,
                                    exchangeRate: rate,
                                    suggestedPrice: newSuggested,
                                },
                                depositRate: doc.defaultDepositRate,
                                priceWarning: product.price < newSuggested,
                                priceSourcing: Math.round(product.price * (1 - (product.sourcingDiscount || 8) / 100)),
                            },
                        });
                    })
                );
            },
        ],
    },
    fields: [
        {
            type: 'tabs',
            tabs: [
                {
                    label: '基础设置',
                    fields: [
                        { name: 'siteName', type: 'text', label: '站点名称', defaultValue: 'SolarMall PH' },
                        {
                            type: 'row',
                            fields: [
                                { name: 'whatsapp', type: 'text', label: 'WhatsApp 号码' },
                                { name: 'email', type: 'text', label: '联系邮箱' },
                            ]
                        },
                        { name: 'address', type: 'textarea', label: '联系地址', localized: true },
                    ],
                },
                {
                    label: '贸易政策与汇率',
                    fields: [
                        {
                            type: 'row',
                            fields: [
                                { name: 'exchangeRate', type: 'number', label: '人民币 -> 披索汇率 (CNY to PHP)', defaultValue: 8.2 },
                            ],
                        },
                        {
                            name: 'defaultDepositRate',
                            type: 'number',
                            label: '默认定金比例 (%)',
                            defaultValue: 30,
                        },
                    ],
                },
                {
                    label: '收款与结算设置',
                    fields: [
                        {
                            name: 'paymentInfo',
                            type: 'group',
                            label: '支付渠道控制',
                            fields: [
                                {
                                    type: 'collapsible',
                                    label: 'GCash 支付配置',
                                    fields: [
                                        { name: 'gcashEnabled', type: 'checkbox', label: '启用 GCash', defaultValue: true },
                                        { type: 'row', fields: [{ name: 'gcashName', type: 'text', label: 'Account Name' }, { name: 'gcashNumber', type: 'text', label: 'Account Number' }] },
                                         { name: 'gcashQR', type: 'upload', relationTo: COLLECTION_SLUG_MEDIA, label: 'GCash QR Code' }
                                    ]
                                },
                                {
                                    type: 'collapsible',
                                    label: 'Maya 支付配置',
                                    fields: [
                                        { name: 'mayaEnabled', type: 'checkbox', label: '启用 Maya', defaultValue: true },
                                        { type: 'row', fields: [{ name: 'mayaName', type: 'text', label: 'Account Name' }, { name: 'mayaNumber', type: 'text', label: 'Account Number' }] },
                                         { name: 'mayaQR', type: 'upload', relationTo: COLLECTION_SLUG_MEDIA, label: 'Maya QR Code' }
                                    ]
                                },
                                {
                                    type: 'collapsible',
                                    label: 'Alipay (支付宝) 配置',
                                    fields: [
                                        { name: 'alipayEnabled', type: 'checkbox', label: '启用 Alipay', defaultValue: false },
                                        { type: 'row', fields: [{ name: 'alipayName', type: 'text', label: '收款人姓名' }, { name: 'alipayAccount', type: 'text', label: '支付宝账号' }] },
                                         { name: 'alipayQR', type: 'upload', relationTo: COLLECTION_SLUG_MEDIA, label: 'Alipay QR Code' }
                                    ]
                                },
                                {
                                    type: 'collapsible',
                                    label: 'Bank Transfer (银行转账) 配置',
                                    fields: [
                                        { name: 'bankEnabled', type: 'checkbox', label: '启用 Bank Transfer', defaultValue: true },
                                        { type: 'row', fields: [{ name: 'bankName', type: 'text', label: 'Bank Name' }, { name: 'bankAccountName', type: 'text', label: 'Account Name' }, { name: 'bankAccountNumber', type: 'text', label: 'Account Number' }] },
                                         { name: 'bankQR', type: 'upload', relationTo: COLLECTION_SLUG_MEDIA, label: 'Bank QR Code' }
                                    ]
                                }
                            ]
                        }
                    ]
                },
                {
                    label: '首页装修',
                    fields: [
                         { name: 'homeFeaturedProducts', type: 'relationship', relationTo: COLLECTION_SLUG_PRODUCTS, hasMany: true, label: '首页货架推荐 (手动排序)' },
                         { name: 'orderedCategories', type: 'relationship', relationTo: COLLECTION_SLUG_CATEGORIES, hasMany: true, label: '侧边栏分类排序' },
                         { name: 'orderedBrands', type: 'relationship', relationTo: COLLECTION_SLUG_BRANDS, hasMany: true, label: '侧边栏品牌排序' },
                    ],
                },
                {
                    label: '侧边抽屉菜单',
                    fields: [
                        {
                            name: 'navMenuItems',
                            type: 'array',
                            label: '管理主导航链接',
                            labels: { singleton: '菜单项', plural: '菜单项' },
                            fields: [
                                {
                                    type: 'row',
                                    fields: [
                                        { name: 'label', type: 'text', label: '菜单显示名称', required: true, admin: { width: '40%' } },
                                        { name: 'link', type: 'text', label: '跳转链接', required: true, admin: { width: '40%' } },
                                        {
                                            name: 'icon',
                                            type: 'select',
                                            label: '预设图标',
                                            admin: { width: '20%' },
                                            options: [
                                                { label: '🏠 首页', value: '🏠' },
                                                { label: '🏬 商城', value: '🏬' },
                                                { label: '🛠️ 安装服务', value: '🛠️' },
                                                { label: '⚡ 方案生成器', value: '⚡' },
                                                { label: '🔧 售后维保', value: '🔧' },
                                                { label: '🎓 商学院', value: '🎓' },
                                                { label: '🏢 关于我们', value: '🏢' },
                                                { label: '👤 用户中心', value: '👤' },
                                                { label: '📜 我的订单', value: '📜' },
                                                { label: '📍 地址管理', value: '📍' },
                                                { label: '💰 积分记录', value: '💰' },
                                                { label: '⚙️ 系统设置', value: '⚙️' },
                                            ]
                                        },
                                    ]
                                },
                                { name: 'description', type: 'text', label: '备注说明 (仅在高亮模式下显示)', admin: { placeholder: '例如: Ready to explore?' } },
                                {
                                    type: 'row',
                                    fields: [
                                        { name: 'isHighLight', type: 'checkbox', label: '高亮渲染 (橙色卡片风格)', defaultValue: false },
                                        { name: 'isExternal', type: 'checkbox', label: '外部链接', defaultValue: false },
                                    ]
                                },
                                {
                                    name: 'subItems',
                                    type: 'array',
                                    label: '次级菜单 (子项目)',
                                    fields: [
                                        {
                                            type: 'row',
                                            fields: [
                                                { name: 'label', type: 'text', label: '子菜单名称', required: true },
                                                { name: 'link', type: 'text', label: '子菜单链接', required: true },
                                            ]
                                        }
                                    ]
                                }
                            ]
                        }
                    ]
                }
            ],
        },
    ],
}