# Presentasi Script - PumpWatch

## Opening (30 detik)

"Halo, saya [Nama]. Hari ini saya ingin memperkenalkan PumpWatch — sebuah platform yang saya bangun untuk memantau memecoin di ekosistem Solana.

PumpWatch membantu trader mengidentifikasi potensi perubahan momentum pasar dan memberikan penilaian risiko yang transparan — tanpa mengeksekusi transaksi atau memberikan jaminan profit.

Saya akan menunjukkan secara live sistem ini bekerja, mulai dari pengambilan data, perhitungan skor, hingga backtesting strategi."

---

## Bagian 1: Arsitektur & Data Ingestion (2 menit)

*"Mari kita mulai dengan melihat arsitektur sistemnya."*

*"Saya menggunakan FastAPI untuk backend karena robust dan performanya bagus untuk API. Untuk frontend, saya pilih Next.js 15 dengan TypeScript untuk tipe safety dan SSR capability."*

*"Data sumber utama adalah DexScreener API — saya menggunakan adapter pattern agar mudah mengganti provider di masa depan."*

*"Backend menjalankan 3 background workers secara paralel:
1. Scanner — scan token baru setiap 5 menit
2. Archiver — archive momentum/risk setiap 1 jam
3. Analytics — compute aggregates setiap 1 jam

Ini memastikan data selalu fresh dan siap ditampilkan ke user."

*[Buka http://localhost:8000/ready]*
"Di sini kita bisa lihat status sistem — database connected, semua worker running. Total ada 66+ tokens yang sudah ter-scans."

*[Buka http://localhost:8000/docs]*
"FastAPI otomatis generate dokumentasi API — ini memudah development dan testing."

---

## Bagian 2: Momentum Scoring Algorithm (3 menit)

*"Sekarang mari lihat bagaimana kita menghitung momentum score — ini adalah inti dari sistem ini."*

*"Saya menggunakan rule-based scoring dengan 6 komponen yang berbeda, masing-masing dengan bobot yang berbeda berdasarkan signifikansinya dalam mendeteksi momentum."*

*"Volume Growth memiliki bobot tertinggi — 25% — karena peningkatan volume seringkali merupakan indikator awal perubahan momentum."*

*[Buka API docs, jalankan endpoint score]*
"Di sini kita bisa lihat detail perhitungan. Token ini memiliki skor total 88 — mari saya jelaskan breakdown-nya:
- Volume growth: 95/100 (1 jam volume 2.5x rata-rata)
- Buy pressure: 80/100 (80% transaksi adalah buy)
- Liquidity: 100/100 (>=\$100k liquidity)
- Dan seterusnya..."

*"Poin penting: setiap komponen memiliki detail tersimpan — user bisa audit kenapa skor seperti ini. Ini menjaga transparansi."*

---

## Bagian 3: Risk Assessment (2 menit)

*"Skor momentum saja tidak cukup — risiko harus dilihat terpisah."*

*"Risk engine memeriksa beberapa hal:
- Minimum liquidity threshold (\$5k)
- Data quality (staleness, completeness)
- Pool age (token baru lebih berisiko)
- Concentration risk

Jika ada hard-block, token tidak akan muncul di watchlist — ini adalah prinsip 'risk-first' yang saya pertahankan."*

*[Buka endpoint risk]*
"Di sini kita lihat risk flags yang detail — liquiditas check pass, data quality pass, dan sebagainya. Status 'unknown' berarti data tidak tersedia — saya tidak menganggapnya aman, melainkan mengindikasikan 'data missing'."

---

## Bagian 4: Historical Analysis (2 menit)

*"Untuk konteks yang lebih baik, kita menyimpan snapshot momentum/risk setiap jam."*

*"Saya menggunakan PostgreSQL dengan jsonb untuk menyimpan komponen score dan flags — ini memberikan fleksibilitas tanpa schema locking."*

*[Run momentum-history endpoint]*
"Di sini kita bisa lihat trend momentum token ini dalam 24 jam terakhir. Volatilitas tinggi di awal, stabil kemudian — ini berguna untuk mengevaluasi konsistensi token."

*[Run analytics overview]*
"Aggregates memberikan gambaran pasar secara makro — 80 tokens total, rata-rata momentum 66, distribusi risiko seperti ini..."

---

## Bagian 5: Alert System (2 menit)

*"Sistem alert memungkinkan user membuat custom rules."*

*"Rule bisa global (untuk semua token) atau per-token (override global untuk spesifik token). Setiap rule punya cooldown per pair agar tidak spam."*

*[Buka frontend alert page]*
"Di sini user bisa manage rules:
- Momentum threshold (minimal skor untuk trigger)
- Risk level max (risiko maksimal yang masih bisa trigger)
- Cooldown (menit antara alerts)
- Priority (high/normal/low)"

*"High priority rules bisa trigger lebih cepat — berguna untuk token yang sangat volatile."*

---

## Bagian 6: Backtesting (2 menit)

*"Sekarang pertanyaan penting: apakah sistem ini benar-benar useful?"*

*"Untuk menjawabnya, saya implementasikan backtesting engine."*

*[Buka backtest page]*
"User bisa run backtest dengan parameter:
- Periode (start/end date)
- Exit strategy (time-based, profit target, stop-loss)
- Fees & slippage assumptions"

*[Run backtest demo]*
"Hasil menunjukkan 29 trades dalam 7 hari dengan win rate 5%. Ini memberikan insight real — sistem ini tidak sempurna, tapi memberikan data-driven basis untuk riset."

---

## Closing (1 menit)

*"Jadi secara singkat, PumpWatch adalah:*

1. *Real-time scanner dari DexScreener*
2. *Rule-based scoring dengan 6 komponen weighted*
3. *Transparent risk assessment*
4. *Historical archive untuk trend analysis*
5. *Custom alert system dengan cooldown*
6. *Backtesting untuk validation*

*"Saat ini masih di MVP stage — ada banyak ruang pengembangan: multi-chain support, ML integration, UI improvements."*

*"Dan terakhir — ini read-only platform. Tidak ada trading execution, tidak ada wallet integration. Ini tools riset, bukan trading bot."*

*"Terima kasih — saya siap jawab pertanyaan!"*

---

## Notes

- **Timing total**: ~12-15 menit presentasi
- **Demo**: 15 menit live testing
- **Q&A**: 5-10 menit

**Tips:**
- Latih dulu tanpa demo
- Jika demo error, katakan: "This is live demo, sometimes things behave unexpectedly — but here's what normally happens"
- Fokus pada problem solved, bukan technical details
