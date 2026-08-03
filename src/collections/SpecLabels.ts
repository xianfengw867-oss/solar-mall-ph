import { CollectionConfig } from 'payload';
import { COLLECTION_SLUG_SPEC_LABELS } from '../constants/slugs';

export const SpecLabels: CollectionConfig = {
    slug: COLLECTION_SLUG_SPEC_LABELS,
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



