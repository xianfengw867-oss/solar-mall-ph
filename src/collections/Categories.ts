import { CollectionConfig } from 'payload'
import { COLLECTION_SLUG_CATEGORIES, COLLECTION_SLUG_PRODUCTS } from '../constants/slugs';

export const Categories: CollectionConfig = {
    slug: COLLECTION_SLUG_CATEGORIES,
    admin: {
        useAsTitle: 'name',
        group: '内容管理',
    },
    access: {
        read: () => true,
    },
    hooks: {
        afterChange: [
            async ({ doc, req, operation }) => {
                // 仅在更新（update）操作时触发批量同步
                if (operation === 'update') {
                    const { payload } = req;

                    const products = await payload.find({
                        collection: COLLECTION_SLUG_PRODUCTS,
                        where: {
                            category: {
                                equals: doc.id,
                            },
                        },
                        limit: 1000,
                        depth: 0,
                    });

                    await Promise.all(
                        products.docs.map((product) => {
                            const cost = product.pricingCalculator ?.costRMB || 0;
                            const rate = product.pricingCalculator ?.exchangeRate || 8.0;

                            // 获取分类最新的策略值
                            const newMargin = doc.categoryDefaults ?.defaultProfitMargin || 0;
                            const newDiscount = doc.categoryDefaults ?.defaultSourcingDiscount || 8;
                            const newRetailMarkup = doc.categoryDefaults ?.defaultRetailMarkup || 30; // 💡 脑洞落地：零售加价率
                            const newWarranty = doc.categoryDefaults ?.defaultWarranty;

                            // 重新计算价格逻辑
                            const suggested = Math.round(cost * rate * (1 + newMargin / 100));
                            const price = product.price || 0;

                            // 💡 核心调整：零售参考价 = 现货价 * (1 + 加价率/100)
                            const retailPrice = Math.round(price * (1 + newRetailMarkup / 100));

                            return payload.update({
                                collection: 'products',
                                id: product.id,
                                data: {
                                    pricingCalculator: {
                                        ...product.pricingCalculator,
                                        profitMargin: newMargin,
                                        suggestedPrice: suggested,
                                    },
                                    retailPrice: retailPrice, // 💡 新增同步字段
                                    sourcingDiscount: newDiscount,
                                    warranty: newWarranty,
                                    priceWarning: price < suggested,
                                    priceSourcing: Math.round(price * (1 - newDiscount / 100)),
                                },
                            });
                        })
                    );
                }
            },
        ],
    },
    fields: [
        {
            name: 'name',
            type: 'text',
            required: true,
            localized: true,
            label: '分类名称',
        },
        {
            name: 'parent',
            type: 'relationship',
            relationTo: COLLECTION_SLUG_CATEGORIES,
            label: '上级分类',
        },
        {
            name: 'categoryDefaults',
            type: 'group',
            label: '该分类默认策略 (策略分发)',
            admin: {
                description: '在此设置后，修改此分类将自动同步该分类下所有商品的利润率、零售加价率、代采折扣和质保。',
            },
            fields: [
                {
                    type: 'row',
                    fields: [
                        {
                            name: 'defaultProfitMargin',
                            type: 'number',
                            label: '预设期望利润率 (%)',
                        },
                        {
                            name: 'defaultRetailMarkup',
                            type: 'number',
                            label: '零售参考加价率 (%)',
                            defaultValue: 30, // 💡 默认为现货价基础上加 30% 作为锚点
                        },
                        {
                            name: 'defaultSourcingDiscount',
                            type: 'number',
                            label: '预设代采让利折扣 (%)',
                            defaultValue: 8,
                        },
                    ],
                },
                {
                    name: 'defaultWarranty',
                    type: 'text',
                    label: '预设质保条款',
                    localized: true,
                },
            ],
        },
    ],
}