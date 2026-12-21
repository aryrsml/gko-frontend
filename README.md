Menampilkan laporan keuangan dan dummy thumbnail cctv.

### Pemutar CCTV EZVIZ

Kamera `EZVIZ_BATTERY_BD*` menggunakan EZUIKit untuk memutar rekaman cloud, dengan
pilihan tanggal terbatas pada H-7 sampai H-1 (zona waktu Asia/Jakarta). Atur
`EZVIZ_AUTH_URL`, `EZVIZ_APP_KEY`, `EZVIZ_APP_SECRET`, `EZVIZ_CAMERA_SERIALS`
(serial dipisahkan koma), dan `EZVIZ_RECORDINGS_ENDPOINT` di environment server.
Jalankan [supabase-ezviz-token.sql](./supabase-ezviz-token.sql) sekali di Supabase
SQL Editor untuk membuat penyimpanan token privat dan lock refresh. Access token
disimpan di tabel Supabase dan diperbarui otomatis saat tersisa kurang dari 24 jam;
Vercel Cron menjalankan pemeriksaan setiap hari pukul 02:00 UTC. Set `CRON_SECRET`
di environment Vercel agar endpoint refresh terjadwal dapat diautentikasi.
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
