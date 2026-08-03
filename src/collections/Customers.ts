import type { CollectionConfig } from 'payload';
import { COLLECTION_SLUG_CUSTOMERS, COLLECTION_SLUG_AREAS, COLLECTION_SLUG_ACTIVE_PLANTS, COLLECTION_SLUG_USERS } from '../constants/slugs';

export const Customers: CollectionConfig = {
  slug: COLLECTION_SLUG_CUSTOMERS,
  auth: {
    // This ensures that the email is unique and that the user can login with it
    // We will use a custom login handler to check the role and redirect
    // This also means we don't need a separate `password` field
  },
  admin: {
    useAsTitle: 'email',
    defaultColumns: ['email', 'role', 'currentPoints', 'pointsLevel', 'commission_snapshot'],
    group: 'UMM',
  },
  hooks: {
    beforeChange: [
      async ({ data, operation }) => {
        if (operation === 'create') {
          if (data.role === 'DEALER' || data.role === 'CHANNEL_PARTNER') {
            data.accountStatus = 'pending';
          } else {
            data.accountStatus = 'active';
          }
        }
        return data;
      },
    ],
  },
  fields: [
    {
      name: 'email',
      type: 'email',
      required: true,
      unique: true,
    },
    {
        name: 'phoneNumber',
        type: 'text',
    },
    {
      name: 'role',
      type: 'select',
      label: '客户业务角色',
      required: true,
      defaultValue: 'END_USER',
      options: [
        { label: '终端用户 (End User)', value: 'END_USER' },
        { label: '渠道商 (Channel Partner)', value: 'CHANNEL_PARTNER' },
        { label: '经销商 (Dealer)', value: 'DEALER' },
        { label: '业务员 (Sales Rep)', value: 'SALES_REP' },
      ],
    },
    {
      name: 'address',
      type: 'relationship',
      relationTo: COLLECTION_SLUG_AREAS,
      label: '客户地址',
      admin: {
        description: '引用 Areas 集合实现 PSGC 标准四级地址级联',
      }
    },
    {
      type: 'collapsible',
      label: '角色专属字段',
      fields: [
        // END_USER fields
        { name: 'home_location', type: 'text', label: '用户家庭地址', admin: { condition: data => data.role === 'END_USER' } },
        { name: 'plant_id', type: 'relationship', relationTo: COLLECTION_SLUG_ACTIVE_PLANTS, label: '关联的电站', admin: { condition: data => data.role === 'END_USER' } },
        
        // CHANNEL_PARTNER fields
        { name: 'company_tax_id', type: 'text', label: '公司税号', admin: { condition: data => data.role === 'CHANNEL_PARTNER' } },
        { name: 'tier_level', type: 'select', label: '渠道等级', options: ['Gold', 'Silver', 'Bronze'], admin: { condition: data => data.role === 'CHANNEL_PARTNER' } },
        { name: 'assigned_sales_id', type: 'relationship', relationTo: COLLECTION_SLUG_USERS, label: '分配的销售代表 (后台用户)', admin: { condition: data => data.role === 'CHANNEL_PARTNER' } },

        // DEALER fields
        { name: 'logistics_preference', type: 'text', label: '偏好的物流公司', admin: { condition: data => data.role === 'DEALER' } },
        { name: 'credit_line', type: 'number', label: '授信额度', admin: { condition: data => data.role === 'DEALER' } },

        // SALES_REP fields
        { name: 'employee_id', type: 'text', label: '员工ID', admin: { condition: data => data.role === 'SALES_REP' } },
        { name: 'commission_rate', type: 'number', label: '个人佣金提成率 (%)', admin: { condition: data => data.role === 'SALES_REP' } },
        { name: 'client_list', type: 'relationship', relationTo: COLLECTION_SLUG_CUSTOMERS, hasMany: true, label: '关联的客户列表', admin: { condition: data => data.role === 'SALES_REP' } },
      ],
    },
    {
      name: 'currentPoints',
      type: 'number',
      label: 'Current Points Balance',
      defaultValue: 0,
      admin: { 
        description: 'Kasalukuyang Puntos',
        readOnly: true, 
        position: 'sidebar' 
      },
    },
    {
      name: 'totalEarnedPoints',
      type: 'number',
      label: 'Total Earned Points',
      defaultValue: 0,
      admin: {
        description: 'Kabuuang Nakamit na Puntos',
        readOnly: true,
        position: 'sidebar',
      },
    },
    {
      name: 'pointsLevel',
      type: 'select',
      label: 'Points Level',
      options: [
        { label: 'Regular', value: 'regular' },
        { label: 'Silver', value: 'silver' },
        { label: 'Gold', value: 'gold' },
      ],
      defaultValue: 'regular',
      admin: {
        description: 'Antas ng Puntos',
        position: 'sidebar',
      },
    },
    {
      name: 'pointsExpiryDate',
      type: 'date',
      label: 'Points Expiry Date',
      admin: {
        description: 'Petsa ng Pag-expire ng Puntos',
        position: 'sidebar',
      },
      defaultValue: () => {
        const now = new Date();
        return new Date(now.getFullYear(), 11, 31); // End of current year
      },
    },
    {
      name: 'commission_snapshot',
      type: 'number',
      label: '[A类] 佣金快照',
      index: true,
      defaultValue: 0,
      admin: { readOnly: true, position: 'sidebar' },
    },
    {
      name: 'accountStatus',
      type: 'select',
      defaultValue: 'active',
      options: [
        { label: 'Active', value: 'active' },
        { label: 'Pending Review', value: 'pending' },
        { label: 'Suspended', value: 'suspended' },
      ],
      admin: {
        position: 'sidebar',
      },
    },
  ],
};
