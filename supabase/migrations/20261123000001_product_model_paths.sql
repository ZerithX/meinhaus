-- Produk yang dibuat lewat migration 20261116000000_product_details masih NULL pada
-- model_glb_path, padahal model .glb-nya ada di bucket `models` (tools/models/out/).
-- Tanpa path ini buildViewerUrl() mengembalikan null → preview 3D kosong dan tombol AR
-- tidak melakukan apa pun (no-op tanpa pesan).
update public.products
   set model_glb_path = 'bbbbbbb1-0000-0000-0000-000000000006/model.glb'
 where id = 'bbbbbbb1-0000-0000-0000-000000000006';

update public.products
   set model_glb_path = 'bbbbbbb1-0000-0000-0000-000000000007/model.glb'
 where id = 'bbbbbbb1-0000-0000-0000-000000000007';
