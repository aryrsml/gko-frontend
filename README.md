Menampilkan laporan keuangan dan dummy thumbnail cctv.

### Pemutar CCTV EZVIZ

Kamera `EZVIZ_BATTERY_BD*` menggunakan EZUIKit untuk memutar rekaman cloud, dengan
pilihan tanggal terbatas pada H-7 sampai H-1 (zona waktu Asia/Jakarta). Atur
`EZVIZ_ACCESS_TOKEN`, `EZVIZ_CAMERA_SERIALS` (serial dipisahkan koma), dan
`EZVIZ_RECORDINGS_ENDPOINT` di environment server.
`NEXT_PUBLIC_EZVIZ_PLAYER_DOMAIN` dan `NEXT_PUBLIC_EZVIZ_PLAYBACK_HOST` mengatur
domain EZUIKit dan host playback di browser. Token hanya diberikan oleh endpoint
terautentikasi ke pemutar EZUIKit. Daftar thumbnail menampilkan rekaman cloud yang
tersedia untuk tanggal terpilih; video diputar setelah thumbnail diklik sesuai
`startTime` dan `stopTime` pada respons daftar rekaman. Kamera lainnya tetap
menggunakan pemutar rekaman Backblaze. Daftar rekaman diambil dari Open Platform
menggunakan waktu Asia/Jakarta.

## Tech Stack
- Next JS latest(App Router, TypeScript, Tailwind CSS,TypeORM,Tanstack)
- Supabase
- Deploy to vercel
