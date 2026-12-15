Menampilkan laporan keuangan dan dummy thumbnail cctv.

### Pemutar CCTV EZVIZ

Kamera `EZVIZ_BATTERY_BD*` menggunakan EZUIKit untuk memutar rekaman cloud, dengan
pilihan tanggal terbatas pada H-7 sampai H-1 (zona waktu Asia/Jakarta). Atur
`EZVIZ_ACCESS_TOKEN` di environment server; token hanya diberikan oleh endpoint
terautentikasi ke pemutar EZUIKit. Daftar thumbnail menampilkan rekaman cloud yang
tersedia untuk tanggal terpilih; video diputar setelah thumbnail diklik. Kamera
lainnya tetap menggunakan pemutar rekaman Backblaze. Daftar rekaman diambil dari
Open Platform `api/lapp/video/by/time` menggunakan waktu Asia/Jakarta.

## Tech Stack
- Next JS latest(App Router, TypeScript, Tailwind CSS,TypeORM,Tanstack)
- Supabase
- Deploy to vercel
