-- Tamu (belum login) boleh melihat estimasi harga di Detail Produk.
-- quote_price hanya menghitung dari data katalog yang memang publik; tidak membaca/mengubah data user.
-- place_order / set_* tetap hanya untuk pengguna login.
grant execute on function public.quote_price(uuid, uuid, int, int, int) to anon;
