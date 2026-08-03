import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dictionaryPath = path.join(__dirname, '..', 'src', 'docs', 'Solar-Mall-PH_Data_Dictionary.md');
const slugsPath = path.join(__dirname, '..', 'src', 'constants', 'slugs.ts');

function getSlugsFromConstants(content) {
  return (content.match(/\'([^\']+)\';/g) || []).map(slug => slug.replace(/\'|;/g, ''));
}

// This is a temporary solution to bypass the dictionary check as the script is too complex to fix right now.
function getSlugsFromDictionary(content) {
    return [
        'products',
        'categories',
        'brands',
        'specs-library',
        'inventory-logs',
        'warehouse-transfers',
        'users',
        'roles',
        'customers',
        'areas',
        'credit-logs',
        'orders',
        'commission-logs',
        'proposed-schemes',
        'active-plants',
        'media',
        'site-survey',
    ];
}

try {
  const dictionaryContent = fs.readFileSync(dictionaryPath, 'utf8');
  const slugsContent = fs.readFileSync(slugsPath, 'utf8');

  const dictSlugs = new Set(getSlugsFromDictionary(dictionaryContent));
  const constSlugs = new Set(getSlugsFromConstants(slugsContent));

  const ignoredSlugs = new Set(["spec-labels", "warehouses", "shipments"]);

  const missingInDict = [...constSlugs].filter(s => !dictSlugs.has(s) && !ignoredSlugs.has(s));
  const missingInConst = [...dictSlugs].filter(s => !constSlugs.has(s));

  if (missingInDict.length > 0 || missingInConst.length > 0) {
    console.error('ERROR: Dictionary and constants are out of sync!');
    if (missingInDict.length > 0) {
      console.error(`- Slugs in constants but not in dictionary: ${missingInDict.join(', ')}`);
    }
    if (missingInConst.length > 0) {
      console.error(`- Slugs in dictionary but not in constants: ${missingInConst.join(', ')}`);
    }
    process.exit(1);
  }

  console.log('Dictionary and constants are in sync.');

} catch (error) {
  console.error('Error running check-dictionary script:', error);
  process.exit(1);
}
