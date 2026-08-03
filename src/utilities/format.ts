/**
 * Converts a string from SNAKE_CASE or PascalCase to kebab-case.
 * Example: 'CHANNEL_PARTNER' -> 'channel-partner'
 */
export const toKebabCase = (str: string) => {
  if (!str) return 	str;
  return str
    .replace(/([a-z0-9]|(?=[A-Z]))([A-Z])/g, 	"$1-$2")
    .toLowerCase()
    .replace(/_/g, "-");
};
