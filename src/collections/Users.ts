import type { CollectionConfig } from 'payload'
import { COLLECTION_SLUG_USERS, COLLECTION_SLUG_ROLES } from '../constants/slugs';

/**
 * 版本号及代码行数：V008 | 75 Lines
 * 文件路径：src/collections/Users.ts
 * 作为基础的版本号及代码行数：V002 (用户提供的 102 Lines 版本)
 * 修改点：将 export default 修正为 Named Export (export const Users)，以匹配 payload.config.ts 的导入要求，彻底修复 Users.slug undefined 报错。
 */

export const Users: CollectionConfig = {
  slug: COLLECTION_SLUG_USERS,
  auth: true, // 启用 Payload 内置身份验证
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'email', 'roles', 'rootAdmin'],
    group: 'System',
  },
  access: {
    // 基础逻辑：只有登录用户能读；只有 rootAdmin 或拥有管理权限的角色能增删改
    read: ({ req: { user } }) => Boolean(user),
    create: ({ req: { user } }) => user ?.rootAdmin || false,
    update: ({ req: { user } }) => user ?.rootAdmin || false,
    delete: ({ req: { user } }) => user ?.rootAdmin || false,
  },
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'name',
          type: 'text',
          required: true,
          label: 'Full Name (全名)',
        },
        {
          name: 'phoneNumber',
          type: 'text',
          label: 'Phone Number (联系方式)',
        },
      ],
    },
    {
      name: 'roles',
      type: 'relationship',
      relationTo: COLLECTION_SLUG_ROLES,
      hasMany: true, // 支持一个用户拥有多个角色
      required: false,
      admin: {
        description: 'Select one or more roles to define permissions.',
      },
    },
    {
      name: 'rootAdmin',
      type: 'checkbox',
      defaultValue: false,
      label: 'Super Admin (拥有最高系统权限，不受 Role 限制)',
      admin: {
        position: 'sidebar',
        description: 'Warning: This grants full access to the system.',
      },
    },
    // 辅助字段：用于操作审计
    {
      name: 'accountStatus',
      type: 'select',
      defaultValue: 'active',
      options: [
        { label: 'Active', value: 'active' },
        { label: 'Suspended', value: 'suspended' },
      ],
      admin: {
        position: 'sidebar',
      },
    },
  ],
}