import { CollectionConfig } from 'payload'
import { COLLECTION_SLUG_MEDIA } from '../constants/slugs';

export const Media: CollectionConfig = {
  slug: COLLECTION_SLUG_MEDIA,
  access: {
    read: () => true,
    // V526: 允许匿名用户上传支付凭证
    create: () => true,
  },
  upload: {
    staticDir: 'media',
    imageSizes: [
      { name: 'thumbnail', width: 400, height: 300, position: 'centre' },
      { name: 'standard', width: 1024, height: null },
    ],
    adminThumbnail: 'thumbnail',
    mimeTypes: ['image/*'],
  },
  admin: {
    defaultColumns: ['filename', 'type', 'alt'],
  },
  fields: [
    { name: 'alt', type: 'text', label: '替代文本 (Alt Text)', localized: true },
    {
      name: 'type',
      type: 'select',
      label: '图片用途分类',
      defaultValue: 'product',
      options: [
        { label: '产品实拍/详情', value: 'product' },
        { label: '品牌 Logo', value: 'logo' },
        { label: '认证/证书/图纸', value: 'doc' },
        { label: '网站 UI 图', value: 'ui' },
        { label: '支付凭证', value: 'receipt' }, // 明确用途
      ],
      admin: { position: 'sidebar' },
    },
  ],
}