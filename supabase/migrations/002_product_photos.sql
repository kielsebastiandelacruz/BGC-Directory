-- BGC Directory: up to five photos per product
-- Run this ONCE in Supabase > SQL Editor. Running it twice by accident is safe.
-- It only adds one new column. Existing products and photos are not changed.

-- products.image_url stays the MAIN photo (the one on the product cards).
-- This new column holds the other photos, four at most.
alter table public.products
  add column if not exists extra_image_urls text[] not null default '{}'
  constraint products_extra_image_urls_check check (
    cardinality(extra_image_urls) <= 4
    and array_position(extra_image_urls, null) is null
  );

-- Tell the Supabase API about the new column right away
notify pgrst, 'reload schema';

-- Shows one row when the update worked
select column_name, data_type
from information_schema.columns
where table_schema = 'public'
  and table_name = 'products'
  and column_name = 'extra_image_urls';
