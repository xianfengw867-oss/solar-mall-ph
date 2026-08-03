import type { CollectionConfig } from 'payload'
import { COLLECTION_SLUG_ROLES } from '../constants/slugs';

/**
 * 版本号及代码行数：V001.1 | 154 Lines
 * 文件路径：src/collections/Roles.ts
 * 作为基础的版本号及代码行数：V001 (用户提供的原始 Infrastructure 版本)
 * 修改点：修正导出方式为 Named Export (export const Roles)，确保与 payload.config.ts 注册引用 100% 兼容。
 */

export const Roles: CollectionConfig = {
    slug: COLLECTION_SLUG_ROLES,
    admin: {
        useAsTitle: 'name',
        defaultColumns: ['name', 'updatedAt'],
        group: 'System',
    },
    access: {
        // 只有登录用户可读；只有拥有 rootAdmin 权限的 Users 可以增删改权限定义
        read: ({ req: { user } }) => Boolean(user),
        create: ({ req: { user } }) => user ?.rootAdmin || false,
        update: ({ req: { user } }) => user ?.rootAdmin || false,
        delete: ({ req: { user } }) => user ?.rootAdmin || false,
    },
    fields: [
        {
            name: 'name',
            type: 'text',
            required: true,
            unique: true,
            label: 'Role Name (e.g. Finance, Logistics Specialist)',
        },
        {
            name: 'description',
            type: 'textarea',
            label: 'Role Description',
        },
        {
            type: 'tabs',
            tabs: [
                {
                    label: 'Order Permissions',
                    fields: [
                        {
                            type: 'group',
                            name: 'orderAccess',
                            label: 'Orders Module (订单模块)',
                            fields: [
                                {
                                    type: 'row',
                                    fields: [
                                        {
                                            name: 'canReadOrders',
                                            type: 'checkbox',
                                            defaultValue: true,
                                            label: 'View Orders (查看订单)',
                                        },
                                        {
                                            name: 'canCreateOrders',
                                            type: 'checkbox',
                                            defaultValue: false,
                                            label: 'Create New Orders (创建订单)',
                                        },
                                    ],
                                },
                                {
                                    type: 'row',
                                    fields: [
                                        {
                                            name: 'canEditBasicInfo',
                                            type: 'checkbox',
                                            defaultValue: false,
                                            label: 'Edit Basic Info (修改地址/备注)',
                                        },
                                        {
                                            name: 'canUpdateStatus',
                                            type: 'checkbox',
                                            defaultValue: false,
                                            label: 'Update Order Status (流转订单状态)',
                                        },
                                    ],
                                },
                            ],
                        },
                    ],
                },
                {
                    label: 'Financial Permissions',
                    fields: [
                        {
                            type: 'group',
                            name: 'financialAccess',
                            label: 'Financial Audit (财务核销 - 红蓝橙区)',
                            fields: [
                                {
                                    name: 'canViewFinancials',
                                    type: 'checkbox',
                                    defaultValue: false,
                                    label: 'View Financial Data (查看财务敏感数据)',
                                },
                                {
                                    name: 'canAuditPayments',
                                    type: 'checkbox',
                                    defaultValue: false,
                                    label: 'Audit Payments (核销红蓝橙区字段)',
                                },
                            ],
                        },
                    ],
                },
                {
                    label: 'Logistics & Products',
                    fields: [
                        {
                            type: 'row',
                            fields: [
                                {
                                    name: 'canManageLogistics',
                                    type: 'checkbox',
                                    defaultValue: false,
                                    label: 'Manage Logistics (物流打单/填发货单号)',
                                },
                                {
                                    name: 'canManageProducts',
                                    type: 'checkbox',
                                    defaultValue: false,
                                    label: 'Manage Products (产品/分类/品牌增删改)',
                                },
                            ],
                        },
                    ],
                },
                {
                    label: 'System Admin',
                    fields: [
                        {
                            name: 'canAccessAdmin',
                            type: 'checkbox',
                            defaultValue: true,
                            label: 'Access Admin UI (进入后台权限)',
                        },
                        {
                            name: 'canManageUsers',
                            type: 'checkbox',
                            defaultValue: false,
                            label: 'Manage Users & Roles (用户及角色管理权限)',
                        },
                    ],
                },
            ],
        },
    ],
}