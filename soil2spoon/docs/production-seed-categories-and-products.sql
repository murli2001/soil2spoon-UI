-- =============================================================================
-- Production seed: categories and products (from DevDataLoader)
-- Run this against your production PostgreSQL DB after schema is applied.
-- Run categories first, then products, then product_images.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. CATEGORIES (run first; ids are referenced by products)
-- -----------------------------------------------------------------------------
INSERT INTO categories (id, name, icon)
VALUES
  ('spices', 'Spices', '🌶️'),
  ('pastes', 'Pastes', '🫙'),
  ('powders', 'Powders', '🧂')
ON CONFLICT (id) DO NOTHING;

-- -----------------------------------------------------------------------------
-- 2. PRODUCTS (category_id references categories.id)
-- -----------------------------------------------------------------------------
INSERT INTO products (
  name, slug, price, original_price, category_id, rating, review_count, net_qty,
  image, fallback_image, description, featured, trending,
  highlights_brand, highlights_product_type, highlights_dietary_preference,
  highlights_key_features, highlights_flavour, highlights_ingredients,
  highlights_allergen_information, highlights_weight, highlights_unit,
  highlights_packaging_type
)
VALUES
  (
    'Garlic Paste',
    'garlic-paste',
    299,
    349,
    'pastes',
    4.8,
    1247,
    '1 pack (200 g)',
    'https://res.cloudinary.com/ddhzj2jfw/image/upload/v1771775127/garlic-paste_vgxtgb.png',
    'https://res.cloudinary.com/ddhzj2jfw/image/upload/v1771775127/garlic-paste_vgxtgb.png',
    'Fresh, pure garlic paste. No preservatives. Perfect for curries, stir-fries and marinades.',
    true,
    true,
    'Soil2Spoon',
    'Paste',
    'Veg',
    'Made with fresh garlic, no preservatives, no added colours, perfect for curries and marinades, stays fresh in fridge.',
    'Garlic',
    'Garlic, Water, Citric Acid',
    'Contains: None known. Processed in a facility that handles tree nuts.',
    '200 g',
    '1 pack (200 g)',
    'Jar'
  ),
  (
    'Garlic Ginger Paste',
    'garlic-ginger-paste',
    249,
    NULL,
    'pastes',
    4.9,
    892,
    '1 pack (200 g)',
    'https://res.cloudinary.com/ddhzj2jfw/image/upload/v1771775127/ginger-garlic-paste_z7nfu9.png',
    NULL,
    'Pure garlic and ginger paste. Convenient and authentic flavour.',
    true,
    true,
    'Soil2Spoon',
    'Paste',
    'Veg',
    'Fresh garlic and ginger blend, no preservatives, time-saving for daily cooking, authentic flavour.',
    'Garlic & Ginger',
    'Garlic, Ginger, Water, Citric Acid',
    'Contains: None known.',
    '200 g',
    '1 pack (200 g)',
    'Jar'
  ),
  (
    'Garlic Powder',
    'garlic-powder',
    199,
    NULL,
    'powders',
    4.9,
    2103,
    '1 pack (100 g)',
    'https://res.cloudinary.com/ddhzj2jfw/image/upload/v1771775127/garlic-powder_bcxrih.png',
    'https://res.cloudinary.com/ddhzj2jfw/image/upload/v1771775127/garlic-powder_bcxrih.png',
    'Fine garlic powder. Convenient, long-lasting. Sprinkle into any dish.',
    true,
    true,
    'Soil2Spoon',
    'Powder',
    'Veg',
    'Fine texture, long shelf life, no added MSG, ideal for seasoning and dry rubs.',
    'Garlic',
    'Garlic (100%)',
    'Contains: None known.',
    '100 g',
    '1 pack (100 g)',
    'Pouch'
  ),
  (
    'Red Chilli Powder',
    'red-chilli-powder',
    199,
    249,
    'spices',
    4.4,
    1892,
    '1 pack (100 g)',
    'https://res.cloudinary.com/ddhzj2jfw/image/upload/v1771775127/red-chilli-powder_upaodo.png',
    NULL,
    'Vibrant red chilli powder. Heat and colour for every curry and snack.',
    false,
    true,
    'Soil2Spoon',
    'Spice',
    'Veg',
    'Vibrant colour and heat, no artificial colours, authentic Indian spice, perfect for curries and snacks.',
    'Spicy',
    'Red Chilli (100%)',
    'Contains: Chilli. May contain: traces of other spices.',
    '100 g',
    '1 pack (100 g)',
    'Pouch'
  )
ON CONFLICT (slug) DO NOTHING;

-- -----------------------------------------------------------------------------
-- 3. PRODUCT_IMAGES (one row per image; product_id from products.id by slug)
-- Skip if row already exists (no unique constraint on product_images).
-- -----------------------------------------------------------------------------
INSERT INTO product_images (product_id, url)
SELECT p.id, 'https://res.cloudinary.com/ddhzj2jfw/image/upload/v1771775127/garlic-paste_vgxtgb.png'
FROM products p
WHERE p.slug = 'garlic-paste'
  AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.product_id = p.id AND pi.url = 'https://res.cloudinary.com/ddhzj2jfw/image/upload/v1771775127/garlic-paste_vgxtgb.png');

INSERT INTO product_images (product_id, url)
SELECT p.id, 'https://res.cloudinary.com/ddhzj2jfw/image/upload/v1771775127/ginger-garlic-paste_z7nfu9.png'
FROM products p
WHERE p.slug = 'garlic-ginger-paste'
  AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.product_id = p.id AND pi.url = 'https://res.cloudinary.com/ddhzj2jfw/image/upload/v1771775127/ginger-garlic-paste_z7nfu9.png');

INSERT INTO product_images (product_id, url)
SELECT p.id, 'https://res.cloudinary.com/ddhzj2jfw/image/upload/v1771775127/garlic-powder_bcxrih.png'
FROM products p
WHERE p.slug = 'garlic-powder'
  AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.product_id = p.id AND pi.url = 'https://res.cloudinary.com/ddhzj2jfw/image/upload/v1771775127/garlic-powder_bcxrih.png');

INSERT INTO product_images (product_id, url)
SELECT p.id, 'https://res.cloudinary.com/ddhzj2jfw/image/upload/v1771775127/red-chilli-powder_upaodo.png'
FROM products p
WHERE p.slug = 'red-chilli-powder'
  AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.product_id = p.id AND pi.url = 'https://res.cloudinary.com/ddhzj2jfw/image/upload/v1771775127/red-chilli-powder_upaodo.png');
