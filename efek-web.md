# Daftar Efek Web — sis_smk

Diadaptasi dari daftar efek web Juki (2026-12-27) untuk aplikasi sis_smk.
Pakai nama efeknya secara spesifik, jangan hanya bilang "animate it".

## Aturan Umum Motion
- Ease-out untuk elemen yang masuk; durasi 150-250ms untuk kebanyakan UI.
- Gerakan terasa hidup, tidak kaku, tidak mengganggu fungsi.
- Hormati `prefers-reduced-motion`: gerakan besar diganti fade.
- Animasi tidak mengubah logika, data, atau hak akses peran.
- Display TV dikecualikan: tetap fullscreen, tanpa scroll, tanpa smooth scroll.
- Di HP target sentuh minimal 44px, bottom nav tidak menimpa konten.

## Sudah Terpasang
1. **Lenis Smooth Scroll** global, sinkron GSAP ScrollTrigger (`src/utils/motionFx.ts`).
2. **GSAP + ScrollTrigger judul per kata**: h1/h2 teks polos muncul per kata
   (naik + rotateX halus, stagger 45ms) saat masuk layar.
3. **Stagger kartu**: kartu masuk berurutan jeda 40ms saat masuk layar.
4. **Hover terangkat**: kartu hover naik 2px + bayangan (hanya perangkat hover).
5. **Scroll Snap**: util `.fx-scroll-snap` untuk carousel horizontal.
6. **Skeleton Loading**: util `.fx-skeleton` shimmer.
7. **Exit/enter toast**: `.fx-toast` masuk spring halus.
8. **Reduced Motion**: semua efek di atas diganti fade / dimatikan.
9. **Bottom Navigation** mobile portal siswa/orang tua (sudah ada).
10. **Ikon menu/tombol**: lucide-react konsisten (sudah ada).

## Belum / Berikutnya (bila diminta)
- Bottom sheet mobile untuk panel pilihan (mis. filter, detail siswa).
- Swipe to dismiss sheet/toast; pull to refresh halaman aplikasi.
- Shared element kartu jurusan -> detail jurusan.
- Morph tombol simpan (loading -> centang -> kembali).
- Rolling numbers statistik dasbor.
- Layout animation saat filter daftar berubah.
