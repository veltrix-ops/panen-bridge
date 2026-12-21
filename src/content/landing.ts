export type AudienceRole = 'buyer' | 'supplier' | 'partner'

export interface NavItem {
  label: string
  href: string
}

export interface ContentCard {
  title: string
  body: string
}

export interface AudienceTab {
  id: AudienceRole
  label: string
  headline: string
  benefits: string[]
  flow: string
  cta: string
}

export interface FaqItem {
  question: string
  answer: string
}

export const content = {
  brand: {
    name: 'PanenBridge',
    tagline: 'Connecting Local Harvests to Global Opportunities.',
  },
  nav: {
    ariaLabel: 'Navigasi utama',
    items: [
      { label: 'Modul', href: '#ecosystem' },
      { label: 'Cara kerja', href: '#how-it-works' },
      { label: 'Untuk siapa', href: '#audiences' },
      { label: 'Transparansi', href: '#trust' },
      { label: 'FAQ', href: '#faq' },
    ] satisfies NavItem[],
    cta: 'Join PanenBridge',
    login: 'Masuk demo',
    menuOpen: 'Buka menu',
    menuClose: 'Tutup menu',
  },
  hero: {
    eyebrow: 'Connecting Local Harvests to Global Opportunities.',
    h1: 'Gabungkan pasokan dari banyak pemasok lokal. Lihat kualitas per batch.',
    sub: 'PanenBridge adalah jaringan B2B yang membantu pembeli menggabungkan komitmen beberapa pemasok, memantau apa yang benar-benar diterima dan lolos pemeriksaan kualitas, serta menemukan mitra layanan pascapanen — dalam satu alur kerja.',
    ctaPrimary: 'Join PanenBridge',
    ctaSecondary: 'Lihat cara kerjanya',
    micro: 'Untuk pembeli, pemasok hasil pertanian, dan mitra layanan.',
    panel: {
      title: 'Progres pool',
      subtitle: 'Permintaan pembeli · Cabai merah · Tujuan Singapura',
      targetLabel: 'Target',
      metricsCaption:
        'Tiga angka dicatat terpisah. Committed tidak berarti received, dan received tidak berarti lolos QC.',
      tableCaption: 'Kontribusi pemasok pada pool demo',
      columns: {
        supplier: 'Pemasok',
        offered: 'Ditawarkan',
        received: 'Diterima',
        passed: 'Lolos QC',
        status: 'Status',
      },
    },
  },
  problem: {
    eyebrow: 'Masalah',
    h2: 'Menyediakan hasil pertanian dalam volume besar lebih sulit dari kelihatannya.',
    lead: 'Tantangan berikut adalah hipotesis yang dirancang untuk dijawab PanenBridge.',
    cards: [
      {
        title: 'Pasokan terfragmentasi',
        body: 'Satu pemasok lokal sering kali tidak dapat memenuhi pesanan besar seorang diri.',
      },
      {
        title: 'Kualitas sulit dilacak',
        body: 'Pembeli perlu tahu dari mana setiap batch berasal dan bagaimana hasil pemeriksaannya.',
      },
      {
        title: 'Layanan sulit dijangkau',
        body: 'Pengumpulan, pemeriksaan, pengemasan, dan penyimpanan butuh mitra yang tepat di lokasi yang tepat.',
      },
    ] satisfies ContentCard[],
  },
  ecosystem: {
    eyebrow: 'Ekosistem',
    h2: 'Satu alur kerja terhubung, tiga modul.',
    lead: 'Setiap modul menjawab satu pertanyaan yang muncul di setiap pembelian.',
    modules: [
      {
        name: 'PanenPool',
        question: 'Siapa yang memasok permintaan?',
        body: 'Ubah satu permintaan pembeli menjadi pool yang dikontribusikan beberapa pemasok, dengan komitmen yang baru dihitung setelah dikonfirmasi.',
        points: [
          'Permintaan dibuat pembeli, bukan katalog pemasok.',
          'Kontribusi dicatat per pemasok.',
          'Progres komitmen terlihat tanpa menggabungkan angka.',
        ],
      },
      {
        name: 'PanenProof',
        question: 'Apakah pasokan memenuhi standar?',
        body: 'Catat asal setiap batch, kuantitas yang diterima, dan hasil pemeriksaan terhadap spesifikasi mutu pembeli.',
        points: [
          'Satu batch, satu identitas.',
          'Hasil pemeriksaan tersimpan per batch.',
          'Riwayat inspeksi tetap ada jika diperiksa ulang.',
        ],
      },
      {
        name: 'PanenPartner',
        question: 'Siapa yang membantu memenuhi permintaan?',
        body: 'Temukan mitra QC, hub pengumpulan, pengemasan, dan layanan pascapanen lain; minta penawaran dan pantau pemesanan.',
        points: [
          'Direktori mitra berdasarkan jenis layanan dan area.',
          'Penawaran harga tercatat, bukan lewat chat.',
          'Pemesanan dan laporan dalam satu alur.',
        ],
      },
    ],
    connector: 'Pool → Prove → Partner. Keluaran setiap langkah menjadi masukan langkah berikutnya.',
    link: 'Lihat penerapannya di alur kerja',
  },
  howItWorks: {
    eyebrow: 'Cara kerja',
    h2: 'Dari satu permintaan menjadi pasokan yang terperiksa.',
    lead: 'Telusuri contoh ilustratif: 2.000 kg cabai merah untuk Singapura. Seluruh angka adalah data demo, bukan hasil nyata.',
    stepperLabel: 'Langkah alur kerja',
    previous: 'Sebelumnya',
    next: 'Berikutnya',
    stepLabel: 'Langkah',
    metrics: {
      committed: { short: 'Committed', label: 'Committed (dikomitmenkan)' },
      received: { short: 'Received', label: 'Received (diterima)' },
      qcPassed: { short: 'QC-Passed', label: 'QC-Passed (lolos QC)' },
      targetOf: 'dari target',
    },
    metricCaption:
      'Committed, received, dan QC-passed dicatat terpisah — satu angka tidak menyiratkan angka lainnya.',
    steps: [
      {
        title: 'Pembeli membuat permintaan',
        body: 'Pembeli menentukan komoditas, volume, spesifikasi mutu, tujuan, dan layanan yang dibutuhkan.',
        detail: 'Cabai merah · target 2.000 kg · tujuan Singapura · layanan: QC, hub pengumpulan, pengemasan',
      },
      {
        title: 'Pemasok berkontribusi',
        body: 'Beberapa pemasok mengajukan kontribusi. Penawaran yang masih tertunda belum dihitung sebagai komitmen.',
        detail: 'Penawaran 500, 700, dan 800 kg dari Pemasok A, B, dan C',
      },
      {
        title: 'Layanan mendukung pemenuhan',
        body: 'Batch diterima di hub pengumpulan. Penyedia layanan dipilih oleh pembeli.',
        detail: 'Seluruh batch diterima di hub pengumpulan',
      },
      {
        title: 'Batch diperiksa',
        body: 'Setiap batch diperiksa terhadap spesifikasi mutu pembeli, lalu hasilnya dicatat per batch.',
        detail: '180 kg ditolak · tingkat lolos 91%',
      },
      {
        title: 'Pembeli meninjau hasil',
        body: 'Pembeli melihat hasil per batch. Kekurangan terhadap target dapat ditindaklanjuti dengan membuka kembali penerimaan.',
        detail: 'Kekurangan 180 kg terhadap target · penerimaan dapat dibuka kembali',
      },
    ],
  },
  preview: {
    eyebrow: 'Pratinjau produk',
    h2: 'Seperti apa bentuknya di dalam aplikasi.',
    lead: 'Tiga panel berikut adalah ilustrasi statis, bukan tangkapan layar aplikasi yang berjalan.',
    panels: {
      pool: {
        title: 'PanenPool',
        subtitle: 'Progres pool dan kontribusi pemasok',
      },
      proof: {
        title: 'PanenProof',
        subtitle: 'Catatan pemeriksaan per batch',
      },
      partner: {
        title: 'PanenPartner',
        subtitle: 'Kartu mitra layanan',
      },
    },
    proofColumns: {
      batch: 'Batch',
      supplier: 'Pemasok',
      received: 'Diterima',
      passed: 'Lolos',
      rejected: 'Ditolak',
      result: 'Hasil',
    },
    proofDisclaimer:
      'Catatan inspeksi operasional — bukan sertifikat ekspor atau sertifikasi fitosanitari.',
    partnerCard: {
      name: 'Mitra layanan contoh',
      type: 'Hub pengumpulan & QC',
      location: 'Sleman, DI Yogyakarta',
      servicesLabel: 'Layanan',
      services: 'QC, hub pengumpulan, pengemasan',
      coverageLabel: 'Cakupan',
      coverage: 'DI Yogyakarta dan sekitarnya',
      capacityLabel: 'Kapasitas',
      capacity: '1.200 kg per hari',
      verificationLabel: 'Verifikasi',
      verification: 'Dalam peninjauan',
      ratingNote: 'Kartu ini tidak menampilkan rating karena belum ada transaksi.',
    },
  },
  audiences: {
    eyebrow: 'Untuk siapa',
    h2: 'Dirancang untuk setiap sisi rantai pasok.',
    lead: 'Pilih peran Anda untuk melihat apa yang berubah.',
    tabsLabel: 'Pilih peran',
    flowLabel: 'Alur Anda',
    tabs: [
      {
        id: 'buyer',
        label: 'Pembeli',
        headline: 'Sumber pasokan lebih dari satu pemasok — tetap dalam kendali.',
        benefits: [
          'Ajukan satu permintaan, lalu gabungkan kontribusi beberapa pemasok.',
          'Lihat volume committed, received, dan QC-passed sebagai angka terpisah.',
          'Temukan dan pilih mitra QC, hub pengumpulan, atau penyimpanan.',
        ],
        flow: 'Buat permintaan → tinjau penawaran → pilih mitra layanan → tinjau hasil batch.',
        cta: 'Gabung sebagai Pembeli',
      },
      {
        id: 'supplier',
        label: 'Pemasok',
        headline: 'Berkontribusi pada permintaan lebih besar dengan peran dan hasil yang jelas.',
        benefits: [
          'Temukan permintaan pembeli yang sesuai komoditas Anda.',
          'Ajukan kontribusi sebagian tanpa menanggung seluruh volume.',
          'Pantau status batch dan hasil pemeriksaan milik Anda.',
        ],
        flow: 'Telusuri permintaan → ajukan kontribusi → konfirmasi komitmen → pantau hasil.',
        cta: 'Gabung sebagai Pemasok',
      },
      {
        id: 'partner',
        label: 'Mitra Layanan',
        headline: 'Ditemukan untuk layanan yang Anda tawarkan.',
        benefits: [
          'Tampilkan jenis layanan, area cakupan, dan kapasitas Anda.',
          'Terima permintaan layanan dan kirim penawaran harga.',
          'Kelola pemesanan dan unggah laporan layanan.',
        ],
        flow: 'Lengkapi profil layanan → terima permintaan → kirim penawaran → kirim laporan.',
        cta: 'Gabung sebagai Mitra Layanan',
      },
    ] satisfies AudienceTab[],
  },
  trust: {
    eyebrow: 'Transparansi',
    h2: 'Dirancang untuk transparansi, bukan klaim berlebihan.',
    lead: 'Kepercayaan di sini berasal dari cara kerja yang bisa diperiksa, bukan dari angka pemasaran.',
    principles: [
      {
        title: 'Contoh selalu diberi label',
        body: 'Setiap angka pada halaman ini adalah data demo dan ditandai sebagai pratinjau ilustratif.',
      },
      {
        title: 'PanenProof bukan sertifikat',
        body: 'Catatan PanenProof adalah catatan inspeksi operasional, bukan sertifikat ekspor atau sertifikasi fitosanitari.',
      },
      {
        title: 'Verifikasi bukan rating',
        body: 'Status verifikasi dan rating adalah dua hal terpisah. Rating tinggi tidak pernah menggantikan verifikasi.',
      },
      {
        title: 'Pembeli tetap memutuskan',
        body: 'Pemasok dan mitra layanan tidak disetujui otomatis; pembeli mengambil keputusan akhir.',
      },
    ] satisfies ContentCard[],
    panelTitle: 'Apa itu PanenProof — dan apa yang bukan',
    isTitle: 'Catatan ini',
    is: [
      'Catatan inspeksi operasional per batch.',
      'Menyimpan asal, kuantitas diterima, dan hasil pemeriksaan.',
      'Mengacu pada spesifikasi mutu yang disepakati pembeli.',
    ],
    isNotTitle: 'Bukan',
    isNot: [
      'Bukan sertifikat ekspor.',
      'Bukan sertifikasi fitosanitari.',
      'Bukan jaminan kepatuhan regulasi.',
    ],
    disclaimerOriginal:
      'PanenProof records are operational inspection records. They are not export certificates or phytosanitary certification.',
    verificationNote: 'Verification status and ratings are separate.',
  },
  commodities: {
    eyebrow: 'Komoditas',
    h2: 'Fokus awal: cabai merah.',
    lead: 'Cakupan komoditas tumbuh berdasarkan kemitraan yang dikonfirmasi. Kami hanya menampilkan yang sudah disepakati.',
    card: {
      name: 'Cabai merah',
      badge: 'Fokus awal',
      body: 'Contoh skenario pada halaman ini menggunakan cabai merah dengan tujuan Singapura.',
    },
    note: 'Komoditas lain akan ditampilkan setelah dikonfirmasi bersama mitra. Tidak ada harga atau stok yang ditampilkan.',
  },
  faq: {
    eyebrow: 'FAQ',
    h2: 'Pertanyaan yang sering muncul.',
    lead: 'Jawaban singkat, tanpa klaim yang belum bisa dibuktikan.',
    items: [
      {
        question: 'Apa itu PanenBridge?',
        answer:
          'Jaringan B2B untuk menggabungkan pasokan hasil pertanian, mencatat kualitas per batch, dan menghubungkan pembeli dengan mitra layanan pascapanen dalam satu alur kerja.',
      },
      {
        question: 'Siapa yang menggunakan PanenBridge?',
        answer:
          'Pembeli berskala besar seperti eksportir, importir, distributor, dan pengolah pangan; pemasok hasil pertanian; serta penyedia layanan pascapanen.',
      },
      {
        question: 'Apakah PanenBridge marketplace?',
        answer:
          'Bukan marketplace konsumen. Alurnya dimulai dari permintaan pembeli, bukan katalog produk, dan halaman ini tidak memiliki keranjang atau pembelian langsung.',
      },
      {
        question: 'Apa itu PanenPool?',
        answer:
          'Pool yang dibentuk dari satu permintaan pembeli, lalu diisi kontribusi beberapa pemasok. Komitmen baru dihitung setelah pembeli menerima penawaran dan pemasok mengonfirmasi.',
      },
      {
        question: 'Apa arti committed, received, dan QC-passed?',
        answer:
          'Tiga angka terpisah: jumlah yang dikomitmenkan, jumlah yang benar-benar diterima di hub, dan jumlah yang lolos pemeriksaan. Pada contoh halaman ini 2.000 kg committed, 2.000 kg received, dan 1.820 kg lolos QC.',
      },
      {
        question: 'Apakah PanenProof sertifikat ekspor?',
        answer:
          'Tidak. PanenProof adalah catatan inspeksi operasional, bukan sertifikat ekspor atau sertifikasi fitosanitari, dan bukan jaminan kepatuhan regulasi.',
      },
      {
        question: 'Apakah rating tinggi berarti mitra sudah terakreditasi?',
        answer:
          'Tidak. Rating mencerminkan pengalaman transaksi, sedangkan verifikasi dan kualifikasi diperiksa terpisah oleh tim platform.',
      },
      {
        question: 'Apakah platform ini sudah berjalan? Berapa biayanya?',
        answer:
          'Halaman ini menampilkan konsep tahap awal dan seluruh contoh bersifat ilustratif. Model harga serta ketersediaan layanan belum ditetapkan.',
      },
      {
        question: 'Bagaimana cara ikut serta?',
        answer:
          'Isi formulir minat di bagian akhir halaman. Saat ini formulir berjalan dalam mode demo sehingga isian belum dikirim ke mana pun.',
      },
    ] satisfies FaqItem[],
  },
  join: {
    eyebrow: 'Bergabung',
    h2: 'Ceritakan bagaimana Anda ingin berpartisipasi.',
    lead: 'Bagikan peran dan pekerjaan Anda. Formulir ini masih mode demo: data tidak dikirim dan tidak disimpan.',
    formLabel: 'Formulir minat bergabung',
    fields: {
      name: 'Nama',
      organisation: 'Organisasi',
      email: 'Email kerja',
      role: 'Peran',
      work: 'Anda bekerja dengan apa?',
      message: 'Pesan (opsional)',
    },
    placeholders: {
      name: 'Nama lengkap',
      organisation: 'Nama perusahaan, kelompok, atau koperasi',
      email: 'nama@perusahaan.com',
      work: 'Contoh: cabai merah, hortikultura, QC, cold storage',
      message: 'Kebutuhan atau pertanyaan Anda',
    },
    roles: [
      { id: 'buyer', label: 'Pembeli', hint: 'Mencari pasokan dalam volume besar' },
      { id: 'supplier', label: 'Pemasok', hint: 'Menawarkan hasil pertanian' },
      { id: 'partner', label: 'Mitra Layanan', hint: 'Menyediakan layanan pascapanen' },
    ],
    submit: 'Join PanenBridge',
    submitting: 'Memeriksa isian…',
    demoNotice:
      'Mode demo: formulir ini belum terhubung ke sistem mana pun. Isian hanya divalidasi di browser dan tidak dikirim.',
    demoResult:
      'Mode demo: isian tidak dikirim ke mana pun. Halaman ini belum memiliki kanal kontak resmi.',
    errors: {
      name: 'Nama wajib diisi.',
      organisation: 'Organisasi wajib diisi.',
      emailRequired: 'Email kerja wajib diisi.',
      emailFormat: 'Format email belum benar.',
      role: 'Pilih salah satu peran.',
      work: 'Ceritakan singkat komoditas atau layanan Anda.',
    },
    privacyNote:
      'Tidak ada data yang dikirim atau disimpan oleh halaman ini. Jangan memasukkan informasi sensitif.',
  },
  footer: {
    navLabel: 'Navigasi footer',
    contactTitle: 'Kontak',
    contactBody: 'Kanal kontak resmi belum ditetapkan untuk konsep ini.',
    statusNote: 'Konsep tahap awal — seluruh contoh pada halaman ini bersifat ilustratif.',
    copyright: '© 2026 PanenBridge. Semua angka pada halaman ini adalah data demo.',
  },
  demo: {
    tag: 'Pratinjau ilustratif — data demo',
    shortTag: 'Data demo',
    badge: {
      accepted: 'Diterima',
      pending: 'Tertunda',
      passed: 'Lolos',
      partiallyPassed: 'Lolos sebagian',
      rejected: 'Ditolak',
    },
  },
} as const

export type Content = typeof content
