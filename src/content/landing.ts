/** Semua copy landing page dikumpulin di sini, jadi edit teks nggak perlu bongkar komponen. */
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

/* Fail fast kalau nomor WhatsApp belum di-set di env. */
const whatsappNumber = import.meta.env.VITE_WHATSAPP_NUMBER?.trim()

if (!whatsappNumber) {
  throw new Error('VITE_WHATSAPP_NUMBER is required')
}

const whatsappBaseUrl = `https://wa.me/${whatsappNumber}`

/* Objek konten utama, di-group per section. */
export const content = {
  brand: {
    name: 'PanenBridge',
    tagline: 'Panen Bersama, Tumbuh Merata.',
  },
  nav: {
    ariaLabel: 'Navigasi utama',
    items: [
      { label: 'Beranda', href: '#top' },
      { label: 'Tentang', href: '#problem' },
      { label: 'Fitur', href: '#ecosystem' },
      { label: 'Cara Kerja', href: '#how-it-works' },
      { label: 'Testimoni', href: '#testimonials' },
      { label: 'FAQ', href: '#faq' },
    ] satisfies NavItem[],
    cta: 'Join PanenBridge',
    login: 'Masuk demo',
    menuOpen: 'Buka menu',
    menuClose: 'Tutup menu',
  },
  /* Hero plus angka statistik yang dianimasikan. */
  hero: {
    h1: 'Menjembatani Panen Lokal ke Peluang',
    h1Accent: 'yang Lebih Besar.',
    sub: 'PanenBridge mempertemukan petani, kelompok tani, mitra layanan, dan pembeli dalam satu ekosistem pertanian yang terhubung.',
    ctaPrimary: 'Jelajahi Ekosistem',
    stats: [
      { count: 2800, suffix: '+ Ton', label: 'Total Data Komitmen' },
      { count: 1500, suffix: '+', label: 'Pengguna Aktif' },
      { count: 2500, suffix: '+', label: 'Kecamatan Terjangkau' },
    ],
  },
  /* Section masalah. */
  problem: {
    eyebrow: 'Masalah',
    h2: 'Menyediakan hasil pertanian dalam volume besar lebih sulit dari kelihatannya.',
    lead: 'Tiga hambatan yang ingin dijawab PanenBridge.',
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
  /* Tiga modul produk. */
  ecosystem: {
    eyebrow: 'Ekosistem',
    h2: 'Satu alur kerja terhubung, tiga modul.',
    lead: 'Tiga modul, satu alur dari permintaan hingga pemenuhan.',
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
    link: 'Lihat penerapannya di alur kerja',
  },
  /* Alur cerita contoh 1.000 kg. */
  howItWorks: {
    eyebrow: 'Cara kerja',
    h2: 'Dari satu permintaan menjadi pasokan yang terperiksa.',
    lead: 'Contoh ilustratif: 1.000 kg cabai dari dua petani.',
    journey: [
      {
        title: 'Satu permintaan, banyak petani.',
        body: 'Pembeli mengajukan permintaan cabai segar, lengkap dengan mutu dan tujuan pengiriman.',
        figure: '1.000 kg diminta',
      },
      {
        title: 'Petani A menyanggupi 600 kg.',
        body: 'Setelah penawarannya diterima, Petani A memuat cabai ke pickup dan berangkat ke titik kumpul.',
        figure: '600 kg',
      },
      {
        title: 'Petani B melengkapi sisanya.',
        body: 'Kedua pickup menuju titik kumpul. Muatannya tetap tercatat atas nama masing-masing petani.',
        figure: '+ 400 kg',
      },
      {
        title: 'Diperiksa, lalu disatukan.',
        body: 'Mitra pengumpul memeriksa mutu tiap muatan, menyatukan yang lolos, dan mengirimnya dengan satu truk.',
        figure: '600 + 400 = 1.000 kg',
      },
      {
        title: 'Seribu kilogram sampai.',
        body: 'Pembeli menerima kiriman di gudangnya dan tetap bisa menelusuri asal setiap muatan.',
        figure: '1.000 kg diterima',
      },
    ],
  },
  /* Tab per peran. */
  audiences: {
    eyebrow: 'Untuk siapa',
    h2: 'Dirancang untuk setiap sisi rantai pasok.',
    lead: 'Pilih peran Anda untuk melihat alurnya.',
    tabsLabel: 'Pilih peran',
    flowLabel: 'Alur Anda',
    tabs: [
      {
        id: 'buyer',
        label: 'Pembeli',
        headline: 'Sumber pasokan lebih dari satu pemasok dan tetap dalam kendali.',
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
  /* Mockup chat dan kartu pesanan. */
  conversation: {
    h2: 'Bisnis tani lebih mudah, dari permintaan sampai pengiriman',
    chat: {
      title: 'Ajukan sekali, petani menanggapi',
      lead: 'Tulis kebutuhan Anda, terima penawaran dari petani, lalu sepakati detailnya dalam satu percakapan.',
      steps: [
        { title: 'Ajukan permintaan', body: 'Isi komoditas, jumlah, mutu, dan tujuan.' },
        { title: 'Pilih penawaran', body: 'Beberapa petani dapat mengisi satu permintaan.' },
        { title: 'Sepakati dan terima', body: 'Atur jadwal kirim, lalu pantau sampai tiba.' },
      ],
      cta: 'Join PanenBridge',
      group: 'Kelompok Tani Sumber Makmur',
      members: 'Petani A, Petani B, Petani C, Petani...',
    },
    orders: {
      title: 'Kelola pesanan lebih mudah',
      lead: 'Pantau penawaran, pesanan, dan pengiriman tanpa harus bertanya berulang kali.',
      items: [
        { title: 'Penawaran diterima', body: 'Pemasok menyetujui harga Anda' },
        { title: 'Pesanan dikirim', body: 'Sayuran segar sedang menuju alamat Anda' },
      ],
    },
    partners: {
      title: 'Mitra yang jelas',
      lead: 'Kenali profil pemasok terverifikasi sebelum bertransaksi, dengan data percakapan yang terjaga.',
    },
  },
  /* Testimoni ilustratif, disclaimer-nya jangan dicopot. */
  testimonials: {
    h2: 'Cerita dari ladang sampai gudang.',
    disclaimer: 'Testimoni ilustratif, bukan dari pengguna asli.',
    reviews: [
      { name: 'Dimas Pratama', initials: 'DP', role: 'Pembeli', stars: 5, comment: 'Satu permintaan bisa diisi beberapa petani. Saya tidak perlu lagi menghubungi mereka satu per satu.' },
      { name: 'Sri Wahyuni', initials: 'SW', role: 'Pemasok', stars: 5, comment: 'Panen kelompok kami tidak selalu cukup untuk satu pesanan besar. Sekarang kami bisa ikut sesuai kemampuan.' },
      { name: 'Rahmat Hidayat', initials: 'RH', role: 'Mitra Layanan', stars: 5, comment: 'Jadwal pemeriksaan dan laporannya ada di satu tempat, jadi tim lapangan tahu apa yang harus dikerjakan.' },
      { name: 'Maria Lestari', initials: 'ML', role: 'Pembeli', stars: 4, comment: 'Asal setiap batch dan hasil pemeriksaannya tercatat. Keputusan terima atau tolak jadi lebih jelas.' },
      { name: 'I Made Surya', initials: 'MS', role: 'Pemasok', stars: 5, comment: 'Jumlah yang saya sanggupi tertulis jelas, tidak tercampur dengan setoran petani lain.' },
      { name: 'Nur Aisyah', initials: 'NA', role: 'Mitra Layanan', stars: 4, comment: 'Permintaan penawaran datang dengan lokasi dan kebutuhan yang lengkap, jadi kami cepat menghitung.' },
      { name: 'Yohanes Kurnia', initials: 'YK', role: 'Pemasok', stars: 5, comment: 'Dari timbang sampai kirim, statusnya bisa saya pantau tanpa harus menelepon berkali-kali.' },
    ],
  },
  /* FAQ dan link WhatsApp. */
  faq: {
    asideCta: 'Tanya lewat WhatsApp',
    whatsappUrl: `${whatsappBaseUrl}?text=Halo%2C%20saya%20ingin%20bertanya%20lebih%20lanjut.`,
    eyebrow: 'FAQ',
    h2: 'Pertanyaan yang sering muncul.',
    lead: 'Jawaban singkat, tanpa klaim yang belum terbukti.',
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
          'Tiga angka terpisah: jumlah yang dikomitmenkan, jumlah yang benar-benar diterima di hub, dan jumlah yang lolos pemeriksaan. Pada contoh halaman ini 1.000 kg committed, 1.000 kg received, dan 1.000 kg lolos QC.',
      },
    ] satisfies FaqItem[],
  },
  /* Form minat, masih mode demo tanpa backend. */
  join: {
    eyebrow: 'Bergabung',
    h2: 'Ceritakan bagaimana Anda ingin berpartisipasi.',
    lead: 'Bagikan peran dan pekerjaan Anda. Formulir ini masih mode demo: data tidak dikirim dan tidak disimpan.',
    formLabel: 'Formulir minat bergabung',
    fields: {
      name: 'Nama lengkap',
      organisation: 'Nama organisasi',
      email: 'Email kerja',
      role: 'Peran',
      work: 'Anda bekerja dengan apa?',
      message: 'Pesan (opsional)',
    },
    placeholders: {
      name: 'John Doe',
      organisation: 'Perusahaan atau koperasi',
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
  /* Footer. */
  footer: {
    navLabel: 'Navigasi footer',
    contactTitle: 'Kontak',
    navTitle: 'Jelajahi',
    contactBody: 'Ada pertanyaan? Hubungi kami.',
    // Ganti tautan Instagram, TikTok, dan alamat email dengan akun resmi.
    socials: [
      { id: 'whatsapp', label: 'WhatsApp', href: whatsappBaseUrl },
      { id: 'instagram', label: 'Instagram', href: 'https://www.instagram.com/' },
      { id: 'email', label: 'Email', href: 'mailto:' },
      { id: 'tiktok', label: 'TikTok', href: 'https://www.tiktok.com/' },
    ],
    statusNote: 'Konsep tahap awal — seluruh contoh pada halaman ini bersifat ilustratif.',
    copyright: '© 2026 PanenBridge. Semua angka pada halaman ini adalah data demo.',
  },
  /* Label badge buat preview data demo. */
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
