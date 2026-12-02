import { getProductImageUrl } from './product-image.util';

describe('getProductImageUrl', () => {
  it('returns the trimmed custom imageUrl when present', () => {
    expect(getProductImageUrl('  /images/custom.jpg  ', 'Pizzas')).toBe('/images/custom.jpg');
  });

  it('falls back to the category default image when imageUrl is empty or null', () => {
    expect(getProductImageUrl(null, 'Pizzas')).toBe('/images/category/Pizzas.jpg');
    expect(getProductImageUrl('   ', '  beverages ')).toBe('/images/category/Beverages.jpg');
    expect(getProductImageUrl(undefined, 'Bakery & Breads')).toBe(
      '/images/category/Bakery & Breads.jpg'
    );
  });

  it('returns null when neither imageUrl nor a known category is provided', () => {
    expect(getProductImageUrl(null, null)).toBeNull();
    expect(getProductImageUrl('', 'Unknown Category')).toBeNull();
  });
});
