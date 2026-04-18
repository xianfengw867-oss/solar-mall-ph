import { GlobalConfig } from 'payload'

const Navigation: GlobalConfig = {
    slug: 'navigation',
    access: { read: () => true },
    fields: [
        {
            name: 'items',
            type: 'array',
            required: true,
            fields: [
                {
                    name: 'label',
                    type: 'text',
                    required: true,
                },
                {
                    name: 'href',
                    type: 'text',
                    required: true,
                },
                {
                    name: 'isFeatured',
                    type: 'checkbox',
                    label: 'Highlight as Featured (e.g., Generator Tool)',
                    defaultValue: false,
                },
                {
                    name: 'subItems',
                    type: 'array',
                    fields: [
                        { name: 'label', type: 'text' },
                        { name: 'href', type: 'text' },
                    ],
                },
            ],
        },
    ],
}

export default Navigation