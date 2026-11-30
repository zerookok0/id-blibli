/* ==========================================================================
   Policy page · 左 .policy-nav / 右 .policy-body
   正文来源：/data/policy.json（{ slug: { title, html } }）
   读不到时用内置完整印尼语兜底正文（每个 slug 都是可独立阅读的条款段落）
   ========================================================================== */
(function () {
  'use strict';

  BL.mount();

  var NAV = [
    ['faq', 'Bantuan & FAQ'],
    ['terms', 'Syarat & Ketentuan'],
    ['privacy', 'Kebijakan Privasi'],
    ['return', 'Pengembalian'],
    ['shipping', 'Pengiriman'],
    ['payment', 'Pembayaran'],
    ['guarantee', 'Garansi'],
    ['seller', 'Jual di Blibli'],
    ['about', 'Tentang Blibli'],
    ['contact', 'Hubungi Kami'],
    ['tiket', 'Blibli Tiket'],
  ];
  var KEYS = NAV.map(function (x) { return x[0]; });

  /* ======================================================================
     内置兜底正文
     ====================================================================== */
  var DEFAULT = {};

  DEFAULT.faq = {
    title: 'Bantuan & FAQ',
    html: [
      '<h2>Bantuan &amp; FAQ</h2>',
      '<p class="meta">Diperbarui 1 Januari 2026 · Berlaku untuk seluruh pengguna Blibli di Indonesia</p>',
      '<p>Pusat Bantuan Blibli adalah halaman pertama yang sebaiknya kamu buka ketika ada pertanyaan tentang pesanan, pembayaran, pengiriman, akun, atau promo. Tim BilibiCare berjaga 24 jam setiap hari, termasuk Sabtu, Minggu, dan hari libur nasional, melalui telepon, WhatsApp, email, dan live chat di aplikasi Blibli. Sebelum menghubungi kami, cek dulu daftar pertanyaan yang paling sering muncul di bawah ini karena sebagian besar jawabannya sudah tersedia di sini.</p>',
      '<h3>Bagaimana cara belanja di Blibli?</h3>',
      '<ul>',
      '<li>Cari produk lewat kolom pencarian atau telusuri kategori di halaman utama.</li>',
      '<li>Buka halaman produk, pilih varian seperti ukuran, warna, atau tipe, lalu tekan <strong>Tambah ke Keranjang</strong>.</li>',
      '<li>Buka keranjang, periksa jumlah barang, kemudian lanjut ke halaman checkout.</li>',
      '<li>Lengkapi alamat pengiriman, pilih kurir, dan tentukan metode pembayaran.</li>',
      '<li>Tekan <strong>Buat Pesanan</strong>. Nomor pesanan akan langsung muncul dan salinan struk dikirim ke email yang terdaftar.</li>',
      '</ul>',
      '<h3>Metode pembayaran apa saja yang diterima?</h3>',
      '<p>Blibli menerima kartu kredit dan kartu debit berlogo Visa, Mastercard, JCB, dan American Express, transfer melalui virtual account BCA, Mandiri, BNI, BRI, dan Permata, dompet digital OVO, GoPay, DANA, dan ShopeePay, pembayaran di gerai melalui kode bayar, serta cicilan 0% untuk kartu kredit bank tertentu dengan tenor 3, 6, dan 12 bulan. Semua transaksi diproses melalui payment gateway bersertifikat PCI-DSS sehingga nomor kartu tidak pernah disimpan di server Blibli.</p>',
      '<h3>Berapa lama pesanan sampai?</h3>',
      '<p>Pesanan yang sudah dibayar sebelum pukul 15.00 WIB pada hari kerja umumnya diproses pada hari yang sama. Estimasi tiba tergantung kurir dan tujuan: Jabodetabek 1–2 hari kerja, kota besar di Jawa 2–3 hari kerja, dan luar Jawa 3–7 hari kerja. Layanan Blibli Express 2 Jam Sampai tersedia untuk area tertentu dengan biaya tambahan yang tertera saat checkout. Posisi paket bisa dipantau kapan saja di menu <strong>Pesanan</strong> pada halaman akun.</p>',
      '<h3>Bagaimana cara membatalkan atau mengembalikan pesanan?</h3>',
      '<p>Pesanan yang belum diproses penjual dapat dibatalkan langsung dari halaman detail pesanan tanpa biaya. Setelah paket diterima, kamu punya waktu 15 hari kalender untuk mengajukan pengembalian bila barang rusak, tidak lengkap, salah kirim, atau tidak sesuai deskripsi. Ajukan lewat tombol <strong>Ajukan Pengembalian</strong>, lampirkan foto atau video barang, lalu tunggu verifikasi maksimal 2 x 24 jam. Untuk detail lengkapnya, buka halaman Pengembalian di menu sebelah kiri.</p>',
      '<h3>Mengapa akun saya terkunci?</h3>',
      '<p>Akun bisa terkunci sementara jika sistem mendeteksi percobaan masuk berulang dengan kata sandi salah, aktivitas mencurigakan, atau penggunaan kode promo di luar ketentuan. Kami akan mengirim notifikasi ke email terdaftar beserta langkah pemulihan. Kamu juga bisa mengatur ulang kata sandi melalui tautan <strong>Lupa kata sandi</strong> di halaman masuk. Jangan pernah membagikan kode OTP kepada siapa pun, termasuk pihak yang mengaku sebagai petugas Blibli.</p>',
      '<h3>Apakah harga di aplikasi dan website sama?</h3>',
      '<p>Harga dasar produk sama di semua kanal resmi Blibli. Perbedaan bisa muncul dari promo yang ditargetkan, voucher pengguna baru, atau program flash sale yang berjalan pada jam tertentu. Harga yang berlaku adalah harga yang tertera pada halaman checkout saat pesanan dibuat, bukan harga saat barang dimasukkan ke keranjang.</p>',
      '<h3>Masih butuh bantuan?</h3>',
      '<p>Hubungi BilibiCare di 0804-1-871-871, WhatsApp 0853-1111-1010, atau email customer.care@blibli.com. Sertakan nomor pesanan agar penanganan lebih cepat. Untuk urusan kerja sama penjual, buka halaman Jual di Blibli; untuk tiket pesawat, hotel, dan acara, buka halaman Blibli Tiket.</p>',
    ].join(''),
  };

  DEFAULT.terms = {
    title: 'Syarat & Ketentuan',
    html: [
      '<h2>Syarat &amp; Ketentuan</h2>',
      '<p class="meta">Berlaku efektif 1 Januari 2026 · Versi 4.2</p>',
      '<p>Syarat dan Ketentuan ini merupakan perjanjian yang mengikat antara kamu sebagai pengguna dengan PT Blibli Sejahtera Niaga sebagai pengelola situs dan aplikasi Blibli. Dengan mendaftar, mengakses, atau bertransaksi di Blibli, kamu menyatakan telah membaca, memahami, dan menyetujui seluruh ketentuan di bawah ini. Jika kamu tidak setuju dengan salah satu bagian, mohon berhenti menggunakan layanan kami.</p>',
      '<h3>1. Definisi</h3>',
      '<p><strong>Blibli</strong> adalah platform perdagangan elektronik yang mempertemukan pembeli dengan penjual pihak ketiga serta menyediakan layanan pendukung seperti pembayaran, pengiriman, dan pengembalian. <strong>Penjual</strong> adalah merchant yang terdaftar dan telah diverifikasi untuk menawarkan produk melalui platform. <strong>Pengguna</strong> adalah setiap orang yang mengakses platform, baik yang sudah memiliki akun maupun belum.</p>',
      '<h3>2. Akun pengguna</h3>',
      '<p>Untuk bertransaksi kamu perlu membuat akun dengan data yang benar, lengkap, dan mutakhir. Kamu bertanggung jawab menjaga kerahasiaan kata sandi serta seluruh aktivitas yang terjadi pada akunmu. Satu orang diperbolehkan memiliki satu akun utama; pembuatan akun ganda untuk mengambil keuntungan dari promo pengguna baru dapat menyebabkan pembatalan pesanan, penarikan voucher, hingga penutupan akun. Kami berhak meminta verifikasi tambahan berupa nomor telepon atau dokumen identitas bila diperlukan.</p>',
      '<h3>3. Pesanan dan harga</h3>',
      '<p>Pesanan dianggap sah setelah kamu menerima konfirmasi nomor pesanan dan pembayaran berhasil diverifikasi. Harga, stok, dan ketersediaan produk dapat berubah sewaktu-waktu mengikuti kondisi penjual. Bila terjadi kesalahan harga yang jelas tidak wajar, kesalahan sistem, atau stok habis setelah pembayaran, kami akan menghubungi kamu untuk menawarkan penggantian produk, kredit toko, atau pengembalian dana penuh. Blibli tidak bertanggung jawab atas kekeliruan harga yang berasal dari informasi di luar platform resmi.</p>',
      '<h3>4. Pembayaran</h3>',
      '<p>Seluruh pembayaran wajib dilakukan melalui kanal resmi yang tersedia di halaman checkout. Blibli tidak pernah meminta transfer ke rekening pribadi, tidak pernah meminta kode OTP, dan tidak pernah mengirim tautan pembayaran melalui pesan singkat di luar domain resmi. Pembayaran yang dilakukan di luar kanal resmi sepenuhnya menjadi risiko pengguna.</p>',
      '<h3>5. Pengiriman dan risiko</h3>',
      '<p>Risiko kepemilikan dan kerusakan barang berpindah kepada pembeli pada saat barang diterima. Kami menyarankan kamu memeriksa kondisi paket di depan kurir dan merekam video saat membuka paket sebagai bukti bila terjadi ketidaksesuaian. Paket yang tidak diambil atau ditolak tanpa alasan sah dapat dikenakan biaya pengiriman kembali.</p>',
      '<h3>6. Konten dan kekayaan intelektual</h3>',
      '<p>Seluruh merek, logo, desain antarmuka, teks, dan perangkat lunak pada platform dilindungi hukum kekayaan intelektual Indonesia. Kamu dilarang menyalin, memodifikasi, menjual ulang, atau menggunakan konten Blibli untuk kepentingan komersial tanpa izin tertulis. Ulasan dan foto yang kamu unggah tetap menjadi milikmu, namun kamu memberikan lisensi non-eksklusif kepada Blibli untuk menampilkannya di platform dan materi pemasaran.</p>',
      '<h3>7. Pembatasan tanggung jawab</h3>',
      '<p>Blibli berperan sebagai penyedia platform. Tanggung jawab atas mutu, keaslian, dan garansi produk berada pada penjual, sedangkan Blibli menyediakan mekanisme pengawasan, mediasi sengketa, dan program jaminan pembelian. Sepanjang diizinkan hukum, tanggung jawab Blibli atas suatu klaim dibatasi pada nilai transaksi yang menjadi pokok sengketa.</p>',
      '<h3>8. Perubahan dan hukum yang berlaku</h3>',
      '<p>Kami dapat memperbarui ketentuan ini dan akan menginformasikan perubahan material melalui email atau pemberitahuan di aplikasi paling lambat 7 hari sebelum berlaku. Ketentuan ini tunduk pada hukum Republik Indonesia. Sengketa diselesaikan terlebih dahulu secara musyawarah; bila tidak tercapai, para pihak sepakat memilih yurisdiksi Pengadilan Negeri Jakarta Selatan.</p>',
    ].join(''),
  };

  DEFAULT.privacy = {
    title: 'Kebijakan Privasi',
    html: [
      '<h2>Kebijakan Privasi</h2>',
      '<p class="meta">Berlaku efektif 1 Januari 2026 · Sesuai UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi</p>',
      '<p>Kebijakan ini menjelaskan data pribadi apa yang kami kumpulkan, mengapa data tersebut diproses, dengan siapa data dibagikan, serta hak yang kamu miliki sebagai subjek data. Kami berkomitmen memperlakukan data pribadimu secara transparan, terbatas pada tujuan yang sah, dan dengan pengamanan yang memadai.</p>',
      '<h3>Data yang kami kumpulkan</h3>',
      '<ul>',
      '<li><strong>Data identitas:</strong> nama lengkap, alamat email, nomor telepon, dan tanggal lahir bila kamu mengisinya.</li>',
      '<li><strong>Data transaksi:</strong> riwayat pesanan, metode pembayaran yang dipilih, alamat pengiriman, dan nomor resi.</li>',
      '<li><strong>Data teknis:</strong> alamat IP, jenis perangkat, sistem operasi, versi aplikasi, dan pengenal iklan perangkat.</li>',
      '<li><strong>Data perilaku:</strong> halaman yang dibuka, kata kunci pencarian, barang yang dilihat, dan isi keranjang.</li>',
      '<li><strong>Data komunikasi:</strong> rekaman percakapan dengan BilibiCare, ulasan, dan rating yang kamu kirim.</li>',
      '</ul>',
      '<h3>Dasar dan tujuan pemrosesan</h3>',
      '<p>Data diproses untuk memenuhi perjanjian jual beli, menjalankan kewajiban hukum seperti perpajakan dan pencatatan transaksi, serta atas dasar kepentingan sah untuk mencegah penipuan dan meningkatkan kualitas layanan. Dengan persetujuan terpisah, data juga digunakan untuk mengirim informasi promo, voucher, dan rekomendasi produk yang relevan.</p>',
      '<h3>Pembagian data kepada pihak ketiga</h3>',
      '<p>Kami hanya membagikan data yang diperlukan kepada penjual terkait pesananmu, perusahaan jasa pengiriman beserta kurir, penyedia layanan pembayaran, penyedia infrastruktur cloud, dan penyedia layanan analitik. Setiap pihak terikat perjanjian kerahasiaan dan hanya boleh memakai data untuk kepentingan layanan yang dimaksud. Kami tidak menjual data pribadi kepada pihak ketiga untuk tujuan apa pun.</p>',
      '<h3>Cookie dan teknologi serupa</h3>',
      '<p>Blibli memakai cookie untuk menjaga sesi masuk, menyimpan isi keranjang, mengingat preferensi bahasa, serta mengukur efektivitas kampanye. Cookie esensial tidak dapat dimatikan karena dibutuhkan agar situs berfungsi. Kamu dapat menghapus atau memblokir cookie lain melalui pengaturan peramban, namun sebagian fitur seperti rekomendasi dan keranjang tersimpan mungkin tidak bekerja optimal.</p>',
      '<h3>Penyimpanan dan keamanan</h3>',
      '<p>Data transaksi disimpan selama 10 tahun sesuai kewajiban hukum perdagangan dan perpajakan, sedangkan data akun disimpan selama akun aktif. Kami menerapkan enkripsi TLS pada seluruh lalu lintas data, pembatasan akses berbasis peran, pencatatan jejak audit, serta pengujian keamanan berkala. Meski demikian, tidak ada sistem yang sepenuhnya bebas risiko, sehingga kami menyarankan penggunaan kata sandi unik dan autentikasi dua faktor.</p>',
      '<h3>Hak kamu sebagai subjek data</h3>',
      '<p>Kamu berhak mengakses dan memperoleh salinan data pribadimu, meminta pembaruan atau perbaikan data yang tidak akurat, meminta penghapusan data bila tidak lagi diperlukan, menarik persetujuan pemrosesan untuk pemasaran, membatasi pemrosesan, memperoleh data dalam format yang dapat dibaca mesin, serta mengajukan keberatan atas pemrosesan tertentu. Permintaan dapat dikirim ke alamat email privasi@blibli.com dengan menyertakan verifikasi identitas. Kami akan menanggapi paling lambat 14 hari kerja.</p>',
      '<h3>Anak di bawah umur</h3>',
      '<p>Layanan Blibli ditujukan untuk pengguna berusia minimal 17 tahun atau yang sudah memiliki Kartu Tanda Penduduk. Kami tidak dengan sengaja mengumpulkan data anak di bawah umur tanpa persetujuan orang tua atau wali. Bila data semacam itu diketahui, kami akan menghapusnya dalam waktu yang wajar.</p>',
      '<h3>Perubahan kebijakan dan kontak</h3>',
      '<p>Perubahan material akan diumumkan melalui email terdaftar atau pemberitahuan di aplikasi. Pertanyaan mengenai kebijakan ini dapat disampaikan kepada Pejabat Pelindungan Data Pribadi Blibli melalui privasi@blibli.com atau surat ke kantor kami di Jakarta Selatan.</p>',
    ].join(''),
  };

  DEFAULT['return'] = {
    title: 'Pengembalian Barang',
    html: [
      '<h2>Pengembalian Barang</h2>',
      '<p class="meta">Berlaku efektif 1 Januari 2026</p>',
      '<p>Kami ingin kamu belanja tanpa ragu. Karena itu setiap pesanan yang memenuhi syarat dapat dikembalikan dalam waktu 15 hari kalender sejak paket diterima, tanpa biaya pengiriman balik untuk kasus yang disebabkan kesalahan penjual atau kerusakan dalam pengiriman.</p>',
      '<h3>Syarat pengembalian</h3>',
      '<ul>',
      '<li>Pengajuan dilakukan maksimal 15 hari kalender setelah status pesanan berubah menjadi Diterima.</li>',
      '<li>Produk masih dalam kondisi lengkap: unit, dus, segel, aksesori, kartu garansi, dan bonus bila ada.</li>',
      '<li>Disertai bukti berupa foto atau video unboxing yang memperlihatkan kondisi paket dan barang.</li>',
      '<li>Bukan produk yang dikecualikan, yaitu produk makanan dan minuman yang sudah dibuka, produk kecantikan dan perawatan tubuh yang segelnya rusak, pakaian dalam, produk digital dan voucher, serta barang yang dibuat khusus atas permintaanmu.</li>',
      '</ul>',
      '<h3>Cara mengajukan</h3>',
      '<p>Buka halaman akun, masuk ke bagian Pesanan, pilih pesanan yang bermasalah, lalu tekan <strong>Ajukan Pengembalian</strong>. Pilih alasan yang paling sesuai, tuliskan penjelasan singkat, dan unggah lampiran. Tim kami akan memverifikasi dalam 2 x 24 jam kerja. Bila disetujui, kamu akan menerima label pengembalian dan instruksi penjemputan paket oleh kurir.</p>',
      '<h3>Pilihan penyelesaian</h3>',
      '<p>Setelah barang kembali dan diperiksa, kamu dapat memilih salah satu dari tiga penyelesaian: penggantian unit dengan produk yang sama, pengembalian dana ke metode pembayaran awal, atau kredit toko senilai penuh ditambah bonus tertentu. Dana dikembalikan paling lambat 7 hari kerja untuk dompet digital dan virtual account, atau 14 hari kerja untuk kartu kredit sesuai kebijakan bank penerbit.</p>',
      '<h3>Barang rusak saat pengiriman</h3>',
      '<p>Jika paket datang dalam kondisi penyok berat, basah, atau tersegel ulang, kamu berhak menolak menerima paket di depan kurir dan melaporkannya melalui BilibiCare pada hari yang sama. Bila baru diketahui setelah paket dibuka, segera buat video unboxing dan ajukan pengembalian dalam 2 x 24 jam agar proses lebih cepat.</p>',
      '<h3>Pengembalian dana parsial</h3>',
      '<p>Untuk pesanan berisi beberapa produk, pengembalian dapat diajukan hanya untuk sebagian barang. Dana yang dikembalikan dihitung proporsional terhadap harga barang yang dikembalikan, termasuk potongan promo yang melekat pada barang tersebut. Ongkos kirim hanya dikembalikan bila seluruh pesanan dikembalikan atau kesalahan berasal dari penjual. Kredit toko yang sudah terpakai pada pesanan lain akan diperhitungkan dalam perhitungan akhir.</p>',
      '<h3>Barang yang tidak diambil</h3>',
      '<p>Paket yang tidak diambil dalam waktu 7 hari sejak percobaan pengiriman terakhir akan dikembalikan ke penjual dan pesanan ditutup. Biaya pengiriman pada kasus ini tidak dikembalikan, kecuali keterlambatan disebabkan kelalaian kurir atau penjual. Kamu tetap dapat memesan ulang produk yang sama selama stok masih tersedia.</p>',
      '<h3>Pengecualian dan sengketa</h3>',
      '<p>Pengembalian dapat ditolak bila barang menunjukkan tanda pemakaian di luar pemeriksaan wajar, segel produk elektronik telah dilepas tanpa laporan kerusakan, atau lampiran bukti tidak mendukung klaim. Kamu tetap dapat mengajukan banding satu kali dengan bukti tambahan. Bila kesepakatan tidak tercapai, Blibli akan menengahi sesuai ketentuan program jaminan pembelian.</p>',
    ].join(''),
  };

  DEFAULT.shipping = {
    title: 'Pengiriman & Ongkos Kirim',
    html: [
      '<h2>Pengiriman &amp; Ongkos Kirim</h2>',
      '<p class="meta">Berlaku efektif 1 Januari 2026</p>',
      '<p>Blibli bekerja sama dengan sejumlah penyedia logistik untuk memastikan paket sampai dengan aman dan dapat dilacak. Pilihan kurir, estimasi waktu, serta biaya pengiriman ditampilkan secara transparan pada halaman checkout sebelum kamu menekan tombol buat pesanan.</p>',
      '<h3>Penyedia logistik</h3>',
      '<p>Kami menggunakan Blibli Express, JNE, J&amp;T Express, SiCepat, AnterAja, Ninja Xpress, Pos Indonesia, ID Express, dan SAP Express. Untuk produk berukuran besar seperti furnitur dan elektronik layar lebar, pengiriman dilakukan oleh kurir khusus dengan layanan pemasangan di tempat pada area tertentu.</p>',
      '<h3>Estimasi waktu tiba</h3>',
      '<table>',
      '<tr><th>Tujuan</th><th>Estimasi</th></tr>',
      '<tr><td>Jabodetabek</td><td>1–2 hari kerja</td></tr>',
      '<tr><td>Kota besar di Pulau Jawa</td><td>2–3 hari kerja</td></tr>',
      '<tr><td>Luar Jawa (Medan, Makassar, Balikpapan, dan sekitarnya)</td><td>3–7 hari kerja</td></tr>',
      '<tr><td>Area terpencil dan kepulauan</td><td>5–12 hari kerja</td></tr>',
      '</table>',
      '<p>Hitungan hari kerja tidak termasuk Sabtu, Minggu, dan hari libur nasional. Pesanan yang dibayar setelah pukul 15.00 WIB diproses pada hari kerja berikutnya.</p>',
      '<h3>Biaya dan gratis ongkir</h3>',
      '<p>Ongkos kirim dihitung berdasarkan berat volumetrik, dimensi paket, jarak, dan jenis layanan yang dipilih. Gratis ongkir berlaku untuk pesanan dengan nilai minimum tertentu, pengguna baru, atau kampanye yang sedang berjalan, dan hanya untuk kurir yang ditandai pada halaman promo. Biaya tambahan dapat muncul untuk pengiriman ke area terpencil, pengiriman instan, atau barang berukuran tidak standar.</p>',
      '<h3>Pelacakan paket</h3>',
      '<p>Nomor resi diterbitkan maksimal 1 x 24 jam setelah pesanan diserahkan ke kurir. Pantau posisi paket melalui menu Pesanan di akun atau melalui situs resmi kurir. Status akan diperbarui otomatis setiap kali kurir memindai paket di titik transit.</p>',
      '<h3>Paket gagal kirim</h3>',
      '<p>Kurir akan mencoba mengantar maksimal tiga kali. Bila penerima tidak berada di tempat, kurir akan menghubungi nomor telepon yang terdaftar. Paket yang gagal diantar karena alamat tidak lengkap atau penerima tidak dapat dihubungi akan dikembalikan ke penjual dan pesanan dapat dibatalkan. Biaya pengiriman pada kasus seperti ini tidak dapat dikembalikan.</p>',
      '<h3>Pengemasan dan perlindungan</h3>',
      '<p>Setiap paket dikemas dengan bahan pelindung sesuai jenis produk. Produk cairan ditempatkan dalam kantong plastik kedap, produk elektronik memakai lapisan gelembung, dan produk berukuran besar memakai kayu atau karton tebal. Bila paket tiba dalam kondisi penyok berat atau basah, kamu berhak menolak menerimanya dan melaporkan kejadian tersebut pada hari yang sama agar proses penggantian dapat segera dibuka.</p>',
      '<h3>Asuransi pengiriman</h3>',
      '<p>Asuransi pengiriman berlaku otomatis untuk pesanan di atas nilai tertentu tanpa biaya tambahan. Bila terjadi kehilangan atau kerusakan selama pengiriman, penggantian diproses berdasarkan nilai transaksi setelah laporan diverifikasi bersama pihak kurir. Untuk pesanan bernilai tinggi, petugas dapat meminta foto kondisi paket sebelum dibuka sebagai kelengkapan berkas klaim.</p>',
      '<h3>Layanan 2 jam sampai</h3>',
      '<p>Untuk wilayah tertentu di Jakarta, Bandung, Surabaya, dan Denpasar, Blibli menyediakan layanan pengiriman dalam 2 jam untuk produk yang ditandai khusus. Layanan ini tersedia setiap hari antara pukul 08.00 dan 20.00 WIB dengan biaya yang tertera saat checkout.</p>',
    ].join(''),
  };

  DEFAULT.payment = {
    title: 'Metode Pembayaran',
    html: [
      '<h2>Metode Pembayaran</h2>',
      '<p class="meta">Berlaku efektif 1 Januari 2026</p>',
      '<p>Blibli menyediakan beragam metode pembayaran agar kamu bisa bertransaksi sesuai kebiasaan. Semua transaksi diproses melalui penyedia pembayaran yang tersertifikasi PCI-DSS, sehingga data kartu dienkripsi dan tidak disimpan pada server kami.</p>',
      '<h3>Pilihan yang tersedia</h3>',
      '<ul>',
      '<li><strong>Kartu kredit:</strong> Visa, Mastercard, JCB, dan American Express, dengan opsi cicilan 0% tenor 3, 6, dan 12 bulan untuk bank mitra.</li>',
      '<li><strong>Kartu debit:</strong> kartu berlogo Visa dan Mastercard dengan fitur 3-D Secure.</li>',
      '<li><strong>Virtual account:</strong> BCA, Mandiri, BNI, BRI, Permata, dan CIMB Niaga.</li>',
      '<li><strong>Dompet digital:</strong> OVO, GoPay, DANA, ShopeePay, dan LinkAja.</li>',
      '<li><strong>Bayar di gerai:</strong> kode pembayaran melalui Alfamart, Indomaret, dan Kantor Pos.</li>',
      '<li><strong>Paylater dan cicilan:</strong> Blibli Paylater serta mitra pembiayaan berizin OJK.</li>',
      '<li><strong>QRIS:</strong> pemindaian kode dari aplikasi bank atau dompet digital apa pun.</li>',
      '</ul>',
      '<h3>Batas waktu pembayaran</h3>',
      '<p>Pesanan dengan metode virtual account, kode bayar gerai, dan QRIS harus diselesaikan dalam 24 jam sejak pesanan dibuat. Pesanan yang belum dibayar sampai batas waktu tersebut akan dibatalkan otomatis dan stok dikembalikan ke penjual. Untuk kartu kredit dan dompet digital, pembayaran berhasil seketika sehingga pesanan langsung diteruskan ke penjual.</p>',
      '<h3>Keamanan transaksi</h3>',
      '<p>Kami tidak pernah meminta kode OTP, PIN, atau nomor kartu lengkap melalui telepon, pesan singkat, maupun aplikasi pesan. Seluruh pembayaran hanya boleh dilakukan melalui halaman checkout resmi. Bila menerima tautan pembayaran mencurigakan, laporkan segera ke BilibiCare agar dapat kami tindak lanjuti.</p>',
      '<h3>Pengembalian dana</h3>',
      '<p>Dana hasil pembatalan atau pengembalian dikirim ke metode pembayaran awal. Waktu proses berbeda per kanal: dompet digital dan virtual account 1–7 hari kerja, kartu kredit hingga 14 hari kerja tergantung bank penerbit, dan kode bayar gerai dikembalikan sebagai kredit toko atau transfer bank setelah verifikasi data rekening.</p>',
      '<h3>Bila pembayaran gagal</h3>',
      '<p>Pembayaran dapat gagal karena dana tidak cukup, sesi virtual account kedaluwarsa, kartu tidak mengizinkan transaksi daring, atau sistem bank sedang dalam pemeliharaan. Periksa status pesanan terlebih dahulu sebelum mencoba kembali, karena percobaan berulang dalam waktu singkat dapat memicu penguncian sementara pada penyedia pembayaran. Bila saldo sudah terpotong namun pesanan berstatus belum dibayar, hubungi BilibiCare dengan melampirkan bukti transaksi agar dapat kami rekonsiliasi bersama mitra pembayaran.</p>',
      '<h3>Voucher dan promo</h3>',
      '<p>Satu pesanan hanya dapat memakai satu voucher utama dan satu voucher pengiriman, kecuali ditentukan lain pada ketentuan promo. Voucher tidak berlaku untuk produk tertentu, tidak dapat ditukar tunai, dan tidak dapat digabung dengan harga khusus yang sudah didiskon penjual. Periksa masa berlaku serta minimal transaksi sebelum menyelesaikan pembayaran karena voucher yang sudah terpakai tidak dapat dikembalikan setelah pesanan dibatalkan sepihak oleh pembeli.</p>',
      '<h3>Tagihan dan bukti pembayaran</h3>',
      '<p>Bukti pembayaran elektronik dikirim ke email terdaftar setelah transaksi berhasil dan dapat diunduh kembali dari halaman detail pesanan. Untuk keperluan klaim garansi atau penggantian, simpan bukti pembayaran tersebut karena penjual dapat memintanya sebagai dokumen pendukung.</p>',
    ].join(''),
  };

  DEFAULT.guarantee = {
    title: 'Garansi Blibli',
    html: [
      '<h2>Garansi Blibli</h2>',
      '<p class="meta">Berlaku efektif 1 Januari 2026</p>',
      '<p>Program Garansi Blibli adalah komitmen kami atas setiap transaksi yang dilakukan melalui platform. Garansi ini melengkapi garansi resmi dari produsen dan tidak mengurangi hakmu sebagai konsumen menurut Undang-Undang Perlindungan Konsumen.</p>',
      '<h3>Cakupan jaminan</h3>',
      '<ul>',
      '<li><strong>100% original:</strong> setiap produk yang dijual penjual terverifikasi dijamin asli. Bila terbukti tidak asli, kamu mendapat pengembalian dana penuh termasuk ongkos kirim.</li>',
      '<li><strong>Garansi resmi:</strong> produk elektronik dan perangkat keras disertai kartu garansi resmi distributor Indonesia sesuai masa yang tertera.</li>',
      '<li><strong>Jaminan tepat waktu:</strong> bila paket melewati estimasi tiba lebih dari 3 hari kerja, kamu berhak atas voucher kompensasi atau pembatalan dengan pengembalian dana penuh.</li>',
      '<li><strong>Perlindungan pembelian:</strong> dana pembayaran ditahan sistem hingga pesanan dikonfirmasi diterima, sehingga kamu terlindungi dari penjual yang tidak mengirim barang.</li>',
      '<li><strong>Jaminan harga:</strong> untuk produk bertanda khusus, selisih harga akan dikembalikan bila harga turun dalam 7 hari setelah pembelian.</li>',
      '</ul>',
      '<h3>Cara mengajukan klaim</h3>',
      '<p>Klaim dapat diajukan melalui halaman detail pesanan dengan memilih <strong>Ajukan Klaim Garansi</strong>. Sertakan nomor pesanan, foto produk, dan penjelasan singkat mengenai masalah yang terjadi. Tim kami akan memverifikasi dalam 2 x 24 jam kerja dan mengarahkanmu ke pusat layanan resmi bila diperlukan pemeriksaan teknis.</p>',
      '<h3>Periode garansi</h3>',
      '<p>Masa garansi dihitung sejak tanggal penerimaan paket, bukan tanggal pemesanan. Untuk produk yang diperbaiki di pusat layanan resmi, masa garansi tidak diperpanjang kecuali dinyatakan lain oleh produsen. Simpan struk pembelian digital dan kartu garansi selama masa berlaku.</p>',
      '<h3>Pengecualian</h3>',
      '<p>Garansi tidak berlaku untuk kerusakan akibat pemakaian tidak wajar, jatuh, terkena air, modifikasi perangkat, pembongkaran oleh pihak tidak resmi, atau penggunaan aksesori tidak sesuai standar. Kerusakan kosmetik ringan yang tidak memengaruhi fungsi perangkat juga tidak termasuk cakupan klaim.</p>',
      '<h3>Garansi penggantian unit</h3>',
      '<p>Untuk kerusakan pabrikan yang terdeteksi dalam 7 hari pertama, kamu dapat memilih penggantian unit baru alih-alih perbaikan selama stok tersedia dan kelengkapan produk masih utuh. Setelah periode tersebut, klaim mengikuti kebijakan pusat layanan resmi dengan estimasi perbaikan 7–21 hari kerja. Selama masa perbaikan, kamu berhak memperoleh informasi perkembangan secara berkala melalui nomor tiket klaim yang diterbitkan sistem.</p>',
      '<h3>Dokumen yang perlu disiapkan</h3>',
      '<p>Siapkan bukti pembelian digital, kartu garansi yang telah diisi, dan kemasan asli produk. Untuk produk elektronik bernilai tinggi, pusat layanan dapat meminta identitas diri guna mencocokkan data pembeli. Dokumen yang tidak lengkap akan memperlambat verifikasi klaim, sehingga sebaiknya semuanya disiapkan sebelum mengajukan permintaan.</p>',
      '<h3>Eskalasi</h3>',
      '<p>Bila klaim ditolak dan kamu menilai keputusan tersebut tidak tepat, ajukan banding melalui BilibiCare dengan bukti tambahan. Kami akan meninjau ulang dalam 5 hari kerja. Jika masih belum sepakat, kamu dapat menempuh jalur penyelesaian sengketa konsumen sesuai peraturan yang berlaku.</p>',
    ].join(''),
  };

  DEFAULT.seller = {
    title: 'Jual di Blibli',
    html: [
      '<h2>Jual di Blibli</h2>',
      '<p class="meta">Diperbarui 1 Januari 2026</p>',
      '<p>Blibli membuka pintu bagi pelaku usaha dari skala rumahan hingga korporasi untuk berjualan di platform kami. Dengan lebih dari 20 juta pengguna aktif dan jaringan logistik nasional, penjual dapat menjangkau pembeli di seluruh Indonesia tanpa perlu membangun toko fisik.</p>',
      '<h3>Syarat pendaftaran</h3>',
      '<ul>',
      '<li>Memiliki usaha yang sah di Indonesia, dibuktikan dengan NIB atau surat izin usaha.</li>',
      '<li>Kartu Tanda Penduduk pemilik usaha dan Nomor Pokok Wajib Pajak.</li>',
      '<li>Rekening bank atas nama badan usaha atau pemilik untuk pencairan dana.</li>',
      '<li>Nomor telepon dan email aktif yang dapat dihubungi tim onboarding.</li>',
      '<li>Produk yang dijual tidak melanggar hukum, tidak mengandung unsur pemalsuan merek, dan memenuhi standar keamanan konsumen.</li>',
      '</ul>',
      '<h3>Langkah membuka toko</h3>',
      '<ul>',
      '<li>Daftar melalui halaman pendaftaran penjual dan verifikasi email serta nomor telepon.</li>',
      '<li>Unggah dokumen legalitas dan data rekening pencairan.</li>',
      '<li>Tunggu verifikasi tim kami, umumnya 2–5 hari kerja.</li>',
      '<li>Lengkapi profil toko, kebijakan pengiriman, dan unggah minimal 10 produk dengan foto berkualitas.</li>',
      '<li>Aktifkan toko dan mulai menerima pesanan.</li>',
      '</ul>',
      '<h3>Skema biaya</h3>',
      '<p>Blibli tidak mengenakan biaya pendaftaran. Pendapatan kami berasal dari komisi per transaksi yang besarnya berbeda menurut kategori, umumnya antara 2% dan 8% dari harga jual sebelum pajak. Biaya layanan tambahan berlaku bila penjual memakai gudang fulfillment Blibli atau jasa iklan promosi berbayar. Seluruh potongan ditampilkan transparan pada laporan keuangan di dashboard penjual.</p>',
      '<h3>Kewajiban penjual</h3>',
      '<p>Penjual wajib memproses pesanan dalam 2 x 24 jam, menjaga akurasi stok, menanggapi pesan pembeli maksimal 1 x 24 jam, serta mematuhi ketentuan pengembalian dan garansi Blibli. Pelanggaran berulang dapat berujung pada penurunan peringkat toko, penangguhan sementara, atau penutupan permanen.</p>',
      '<h3>Jenjang keanggotaan penjual</h3>',
      '<p>Setiap penjual dimulai pada tingkat dasar dan dapat naik ke tingkat unggulan berdasarkan kecepatan pemrosesan pesanan, tingkat pembatalan, kualitas produk, serta rating pembeli. Penjual unggulan memperoleh prioritas tampilan di halaman pencarian, akses lebih awal ke program flash sale, dan batas jumlah produk yang lebih tinggi. Peringkat toko dievaluasi setiap bulan dan penurunan mutu layanan dapat mengembalikan toko ke tingkat sebelumnya.</p>',
      '<h3>Pengiriman dan pengemasan</h3>',
      '<p>Penjual wajib mengemas produk dengan bahan pelindung yang memadai sesuai jenis barang, menyertakan label pengiriman resmi, dan menyerahkan paket ke kurir sebelum batas waktu yang ditentukan. Untuk produk pecah belah, tambahkan lapisan gelembung dan tanda peringatan pada kemasan. Kesalahan pengemasan yang menyebabkan kerusakan menjadi tanggung jawab penjual dan dapat memengaruhi penilaian kinerja toko.</p>',
      '<h3>Pajak dan pencatatan keuangan</h3>',
      '<p>Penjual bertanggung jawab atas kewajiban perpajakan atas penjualan yang dilakukan, termasuk penerbitan faktur pajak bila berstatus pengusaha kena pajak. Blibli menyediakan laporan transaksi bulanan yang dapat diunduh sebagai dasar pencatatan keuangan. Pemotongan pajak, bila diwajibkan peraturan, dilakukan sesuai ketentuan yang berlaku dan dicantumkan pada laporan pencairan dana.</p>',
      '<h3>Dukungan dan pembinaan</h3>',
      '<p>Setiap penjual baru mendapat pendampingan onboarding, pelatihan optimasi foto dan judul produk, akses ke program flash sale, serta laporan analitik penjualan. Untuk pertanyaan lebih lanjut, hubungi tim merchant melalui merchant.support@blibli.com.</p>',
    ].join(''),
  };

  DEFAULT.about = {
    title: 'Tentang Blibli',
    html: [
      '<h2>Tentang Blibli</h2>',
      '<p class="meta">Diperbarui 1 Januari 2026</p>',
      '<p>Blibli adalah platform perdagangan elektronik Indonesia yang menghadirkan pengalaman belanja dengan sensasi berjalan di pusat perbelanjaan. Sejak berdiri pada 2010, Blibli tumbuh dari layanan belanja online menjadi ekosistem digital yang mencakup ritel, perjalanan, hiburan, dan kebutuhan harian.</p>',
      '<h3>Siapa kami</h3>',
      '<p>Kami dikelola oleh PT Blibli Sejahtera Niaga dan bermitra dengan ribuan penjual terverifikasi, mulai dari usaha mikro hingga merek global. Misi kami sederhana: membuat belanja online terasa aman, nyaman, dan terpercaya bagi semua orang di Indonesia, dari kota besar sampai daerah yang baru terhubung internet.</p>',
      '<h3>Ekosistem layanan</h3>',
      '<ul>',
      '<li><strong>Blibli Marketplace:</strong> elektronik, fesyen, kecantikan, kebutuhan rumah tangga, mainan, dan olahraga.</li>',
      '<li><strong>Blibli Tiket:</strong> tiket pesawat, hotel, kereta antarkota, dan tiket acara hiburan.</li>',
      '<li><strong>Blibli Grocery:</strong> kebutuhan pokok harian dan bahan segar dengan pengiriman cepat.</li>',
      '<li><strong>Blibli Paylater:</strong> metode pembayaran fleksibel bekerja sama dengan mitra pembiayaan berizin OJK.</li>',
      '<li><strong>Blibli Seller Center:</strong> pusat pengelolaan toko bagi penjual, termasuk alat analitik dan iklan.</li>',
      '</ul>',
      '<h3>Nilai yang kami pegang</h3>',
      '<p>Kami percaya kepercayaan dibangun dari hal kecil yang konsisten: produk yang benar-benar asli, harga yang jujur, estimasi pengiriman yang realistis, dan layanan pelanggan yang benar-benar menjawab. Karena itu setiap pesanan dilindungi program jaminan pembelian dan setiap keluhan memiliki jalur eskalasi yang jelas.</p>',
      '<h3>Tim dan kantor</h3>',
      '<p>Blibli berkantor pusat di Jakarta Selatan dengan pusat operasional dan gudang fulfillment di beberapa kota besar. Ribuan karyawan bekerja di ranah teknologi, operasi logistik, layanan pelanggan, dan pengembangan bisnis, didukung mitra kurir di seluruh nusantara.</p>',
      '<h3>Keberlanjutan dan komunitas</h3>',
      '<p>Kami menjalankan program pengemasan ramah lingkungan, pelatihan literasi digital untuk UMKM, serta inisiatif donasi yang menghubungkan pembeli dengan lembaga sosial terverifikasi. Sampai akhir 2025, lebih dari 100 ribu pelaku usaha kecil telah bergabung sebagai penjual di platform kami.</p>',
      '<h3>Perjalanan kami</h3>',
      '<p>Blibli memulai layanan belanja online pada 2010 dengan fokus pada produk elektronik dan perlengkapan rumah tangga. Seiring bertambahnya mitra dan pengguna, layanan berkembang ke fesyen, kecantikan, kebutuhan harian, perjalanan, dan hiburan. Perluasan ekosistem ini dilakukan bertahap dengan tetap menjaga kualitas layanan, keaslian produk, dan kecepatan pengiriman di berbagai wilayah Indonesia.</p>',
      '<h3>Tonggak pencapaian</h3>',
      '<p>Hingga akhir 2025, platform kami melayani jutaan transaksi setiap bulan, menghubungkan puluhan ribu penjual terverifikasi, dan menjangkau pengiriman ke hampir seluruh kabupaten di Indonesia. Kami juga mengoperasikan pusat layanan pelanggan dengan dukungan bahasa Indonesia dan Inggris, serta terus menambah kapasitas gudang fulfillment di kota-kota utama.</p>',
      '<h3>Informasi perusahaan</h3>',
      '<p>Nama badan usaha: PT Blibli Sejahtera Niaga. Alamat kantor pusat: Jl. Prof. Dr. Satrio, Kuningan, Jakarta Selatan 12940. Untuk pertanyaan media, hubungi press@blibli.com; untuk pertanyaan umum, gunakan halaman Hubungi Kami.</p>',
    ].join(''),
  };

  DEFAULT.contact = {
    title: 'Hubungi Kami',
    html: [
      '<h2>Hubungi Kami</h2>',
      '<p class="meta">Diperbarui 1 Januari 2026</p>',
      '<p>Tim BilibiCare siap membantu setiap hari, 24 jam, termasuk hari libur nasional. Pilih kanal yang paling nyaman untukmu. Agar penanganan lebih cepat, siapkan nomor pesanan dan alamat email yang terdaftar pada akun.</p>',
      '<h3>Kanal layanan pelanggan</h3>',
      '<ul>',
      '<li><strong>Telepon:</strong> 0804-1-871-871 (bebas pulsa dari seluruh Indonesia).</li>',
      '<li><strong>WhatsApp:</strong> 0853-1111-1010, tersedia 24 jam dengan balasan otomatis terlebih dahulu.</li>',
      '<li><strong>Email:</strong> customer.care@blibli.com, dijawab maksimal 2 x 24 jam kerja.</li>',
      '<li><strong>Live chat:</strong> tombol bantuan di pojok kanan bawah aplikasi dan situs.</li>',
      '<li><strong>Media sosial:</strong> akun resmi Blibli di Facebook, Instagram, X, dan YouTube.</li>',
      '</ul>',
      '<h3>Kantor pusat</h3>',
      '<p>PT Blibli Sejahtera Niaga<br>Jl. Prof. Dr. Satrio, Kuningan<br>Jakarta Selatan 12940, DKI Jakarta, Indonesia<br>Senin–Jumat, pukul 09.00–17.00 WIB (kunjungan dengan perjanjian).</p>',
      '<h3>Kontak khusus</h3>',
      '<ul>',
      '<li>Kerja sama penjual: merchant.support@blibli.com</li>',
      '<li>Pelindungan data pribadi: privasi@blibli.com</li>',
      '<li>Hubungan media: press@blibli.com</li>',
      '<li>Laporan penyalahgunaan atau penipuan: abuse@blibli.com</li>',
      '</ul>',
      '<h3>Kiat aman saat menghubungi kami</h3>',
      '<p>Petugas Blibli tidak pernah meminta kata sandi, kode OTP, PIN kartu, atau meminta transfer ke rekening pribadi. Seluruh komunikasi resmi menggunakan domain blibli.com. Bila menerima panggilan atau pesan mencurigakan yang mengatasnamakan Blibli, hentikan percakapan dan laporkan ke abuse@blibli.com disertai tangkapan layar.</p>',
      '<h3>Cara menyampaikan keluhan</h3>',
      '<p>Keluhan sebaiknya disampaikan secara tertulis melalui email atau formulir bantuan agar memiliki jejak digital. Sertakan nomor pesanan, tanggal transaksi, kronologi singkat, dan bukti pendukung seperti foto, tangkapan layar, atau rekaman percakapan. Kami akan mengirim nomor tiket keluhan yang bisa kamu gunakan untuk menanyakan perkembangan penanganan. Satu keluhan sebaiknya membahas satu masalah agar tidak tercampur dan lebih cepat diselesaikan. Bila kamu menghubungi lewat telepon, catat nama petugas dan waktu panggilan sebagai referensi.</p>',
      '<h3>Kantor layanan tambahan</h3>',
      '<p>Selain kantor pusat, Blibli memiliki titik layanan di Bandung, Surabaya, Medan, dan Makassar yang melayani pengambilan dokumen kerja sama penjual serta konsultasi usaha. Kunjungan hanya dilayani pada hari kerja dengan janji temu yang dibuat minimal satu hari sebelumnya melalui tim merchant support. Layanan di titik ini tidak melayani pengembalian barang secara langsung; pengembalian tetap dilakukan melalui kurir yang ditugaskan sistem.</p>',
      '<h3>Program kemitraan</h3>',
      '<p>Untuk brand, agensi, dan lembaga yang ingin bekerja sama di bidang promosi bersama, pengisian konten, atau program afiliasi, silakan kirim proposal ringkas ke partnership@blibli.com. Sertakan profil perusahaan, cakupan audiens, serta bentuk kerja sama yang diusulkan. Tim kemitraan akan meninjau dan menghubungi kembali dalam 10 hari kerja bila ada kesesuaian dengan rencana kampanye kami.</p>',
      '<h3>Masukan dan apresiasi</h3>',
      '<p>Kami membaca setiap masukan yang masuk, termasuk pujian untuk petugas layanan pelanggan. Bila kamu merasa pelayanan kami sudah baik atau sebaliknya perlu diperbaiki, sampaikan melalui kanal resmi di atas agar dapat kami tindak lanjuti secara internal. Masukan yang menyertakan nomor pesanan dan nama petugas akan lebih mudah ditelusuri pada sistem pencatatan percakapan kami.</p>',
      '<h3>Waktu tanggap</h3>',
      '<p>Keluhan terkait pesanan yang sedang berjalan diprioritaskan dengan target tanggap 2 jam melalui telepon dan WhatsApp. Permintaan pengembalian dana diverifikasi maksimal 2 x 24 jam kerja, sedangkan sengketa dengan penjual diselesaikan maksimal 7 hari kerja setelah semua bukti diterima.</p>',
    ].join(''),
  };

  DEFAULT.tiket = {
    title: 'Blibli Tiket',
    html: [
      '<h2>Blibli Tiket</h2>',
      '<p class="meta">Berlaku efektif 1 Januari 2026</p>',
      '<p>Blibli Tiket adalah layanan pemesanan tiket pesawat, hotel, kereta antarkota, dan acara hiburan yang terintegrasi dengan akun Blibli. Semua pemesanan diproses oleh mitra resmi sehingga harga yang tampil sudah termasuk pajak dan biaya layanan yang berlaku.</p>',
      '<h3>Pemesanan tiket pesawat</h3>',
      '<p>Masukkan kota asal dan tujuan, tanggal perjalanan, jumlah penumpang, lalu pilih penerbangan yang tersedia. Pastikan nama penumpang ditulis persis seperti pada kartu identitas karena perubahan nama umumnya tidak diizinkan maskapai. Setelah pembayaran berhasil, e-ticket dikirim ke email dalam waktu 15 menit.</p>',
      '<h3>Pemesanan hotel</h3>',
      '<p>Pilih tanggal menginap dan jumlah kamar, lalu bandingkan fasilitas serta kebijakan pembatalan tiap properti. Sebagian hotel menyediakan opsi bayar di tempat, sebagian mewajibkan pembayaran penuh di muka. Konfirmasi reservasi diterbitkan atas nama pemesan dan harus ditunjukkan saat check-in bersama identitas yang berlaku.</p>',
      '<h3>Kereta dan acara</h3>',
      '<p>Tiket kereta mengikuti sistem penomoran kursi dan jadwal operator. Untuk acara hiburan, tiket umumnya bersifat tidak dapat dikembalikan kecuali acara dibatalkan atau dijadwalkan ulang oleh penyelenggara. Kode tiket elektronik harus ditukar di lokasi sesuai instruksi yang tertera pada e-ticket.</p>',
      '<h3>Perubahan dan pembatalan</h3>',
      '<p>Kebijakan perubahan dan pembatalan mengikuti aturan maskapai, hotel, operator kereta, atau penyelenggara acara. Biaya pembatalan ditampilkan pada halaman pemesanan sebelum kamu membayar. Pengajuan perubahan dilakukan melalui menu Pesanan lalu pilih Tiket, dan akan dikenakan selisih harga bila tarif baru lebih tinggi.</p>',
      '<h3>Pengembalian dana tiket</h3>',
      '<p>Dana tiket yang dibatalkan dikembalikan ke metode pembayaran awal setelah mendapat persetujuan mitra. Prosesnya berkisar 7–30 hari kerja tergantung kebijakan maskapai atau hotel. Untuk pembatalan karena maskapai mengubah jadwal secara signifikan, kamu berhak memilih penjadwalan ulang tanpa biaya atau pengembalian dana penuh.</p>',
      '<h3>Dokumen perjalanan dan bagasi</h3>',
      '<p>Pastikan masa berlaku identitas dan paspor minimal enam bulan sejak tanggal kepulangan untuk perjalanan internasional. Untuk penerbangan domestik, kartu tanda penduduk atau kartu pelajar berlaku. Bayi di bawah dua tahun dikenakan tarif khusus dan harus didampingi penumpang dewasa. Periksa ketentuan bagasi masing-masing maskapai karena batas berat, jumlah koli, dan dimensi berbeda antara kelas ekonomi dan kelas di atasnya; kelebihan bagasi dibayar langsung di konter maskapai.</p>',
      '<h3>Perlindungan perjalanan</h3>',
      '<p>Blibli Tiket menyediakan opsi asuransi perjalanan pada tahap pemesanan untuk penerbangan dan hotel tertentu. Asuransi mencakup pembatalan mendadak, keterlambatan keberangkatan, dan kehilangan bagasi sesuai polis mitra asuransi. Klaim dilakukan langsung kepada penerbit polis dengan melampirkan bukti perjalanan, e-ticket, dan laporan resmi dari maskapai atau pihak berwenang di lokasi kejadian.</p>',
      '<h3>Bantuan perjalanan</h3>',
      '<p>Untuk kendala di bandara, stasiun, atau hotel, hubungi BilibiCare di 0804-1-871-871 dengan menyebutkan kode pemesanan. Tim kami dapat menghubungi mitra secara langsung untuk penyelesaian di lapangan. Simpan e-ticket dan bukti pembayaran sampai perjalanan selesai.</p>',
    ].join(''),
  };

  /* ======================================================================
     状态与渲染
     ====================================================================== */
  var navEl = BL.$('#policy-nav');
  var bodyEl = BL.$('#policy-body');
  var titleEl = BL.$('#policy-title');
  var leadEl = BL.$('#policy-lead');
  var remote = null;
  var current = null;

  function normSlug(s) {
    s = String(s || '').toLowerCase().trim();
    return KEYS.indexOf(s) === -1 ? 'faq' : s;
  }

  function entryTitle(slug) {
    if (remote && remote[slug] && remote[slug].title) return remote[slug].title;
    return DEFAULT[slug].title;
  }

  function buildNav() {
    if (!navEl) return;
    navEl.innerHTML = NAV.map(function (x) {
      return '<a href="/policy?slug=' + x[0] + '" data-slug="' + x[0] + '">' + BL.fmt.esc(entryTitle(x[0])) + '</a>';
    }).join('');
  }

  function urlFor(slug) {
    var u = new URL(location.href);
    u.searchParams.set('slug', slug);
    return u.pathname + '?' + u.searchParams.toString() + (u.hash || '');
  }

  function paint(slug) {
    slug = normSlug(slug);
    current = slug;

    var title = entryTitle(slug);
    var html = '';

    if (remote && remote[slug] && typeof remote[slug].html === 'string' && remote[slug].html.trim()) {
      html = remote[slug].html;
      if (html.indexOf('<h2') !== 0) html = '<h2>' + BL.fmt.esc(title) + '</h2>' + html;
    } else {
      html = DEFAULT[slug].html;
    }

    if (bodyEl) bodyEl.innerHTML = html;
    if (titleEl) titleEl.textContent = title;
    if (leadEl) leadEl.textContent = 'Halaman resmi Blibli · ' + title;
    document.title = title + ' | Blibli';

    if (navEl) {
      BL.$$('a', navEl).forEach(function (a) {
        a.classList.toggle('on', a.getAttribute('data-slug') === slug);
        if (a.getAttribute('data-slug') === slug) a.setAttribute('aria-current', 'page');
        else a.removeAttribute('aria-current');
      });
    }
  }

  function go(slug, push) {
    slug = normSlug(slug);
    if (push !== false && window.history && history.pushState) {
      try { history.pushState({ slug: slug }, '', urlFor(slug)); } catch (e) {}
    }
    paint(slug);
  }

  if (navEl) {
    navEl.addEventListener('click', function (e) {
      var a = e.target.closest ? e.target.closest('a[data-slug]') : null;
      if (!a) return;
      /* 允许新标签页打开 */
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault();
      var slug = a.getAttribute('data-slug');
      if (slug === current) return;
      go(slug, true);
    });
  }

  window.addEventListener('popstate', function () {
    paint(BL.qs('slug', current || 'faq'));
  });

  /* 首屏：先用内置正文，避免空白 */
  buildNav();
  paint(BL.qs('slug', 'faq'));

  /* 再尝试 /data/policy.json，成功则覆盖 */
  BL.data.policy().then(function (data) {
    if (!data || typeof data !== 'object') return;
    remote = data;
    buildNav();
    paint(current);
  }).catch(function () {
    /* 文件还没生成：保持内置正文，不报错 */
  });
})();
