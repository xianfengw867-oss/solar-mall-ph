import { CollectionConfig } from 'payload';

export const SpecLabels: CollectionConfig = {
    slug: 'spec-labels',
    admin: {
        useAsTitle: 'name',
        group: 'Internal Configuration',
    },
    fields: [
        {
            name: 'name',
            type: 'text',
            required: true,
            label: 'Specification Label (e.g. Rated Power, Input Voltage)',
        },
    ],
};

export default SpecLabels;