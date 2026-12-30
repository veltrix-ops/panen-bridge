<script setup lang="ts">
/* Tombol "Panduan" + dialog tutorial singkat sesuai role user. */
import { computed, nextTick, ref } from 'vue'
import { useRouter } from 'vue-router'
import { BookOpen, X } from '@lucide/vue'
import { useAuthStore } from '../../stores/auth'

/* konten panduan buyer: judul, halaman tujuan, langkah */
const BUYER_TOPICS = [
  {
    title: 'Buat permintaan',
    to: '/app/buyer/requests/create',
    steps: [
      'Isi judul, target (kg), dan deadline minimal H-7.',
      'Pakai alamat utama, atau pilih "Ubah alamat".',
      'Pilih wilayah pemasok yang Anda cari.',
      'Tambahkan mitra layanan bila perlu, lalu tekan "Buat permintaan".',
    ],
  },
  {
    title: 'Menilai penawaran',
    to: '/app/buyer/requests?tab=attention',
    steps: [
      'Buka permintaan yang bertanda penawaran baru.',
      'Di tab "Penawaran", bandingkan jumlah, harga, dan rating pemasok.',
      'Tekan "Terima" atau "Tolak", lalu konfirmasi.',
      'Pantau jumlah terkumpul di tab "Ringkasan".',
    ],
  },
  {
    title: 'Mitra layanan dan booking',
    to: '/app/buyer/partners',
    steps: [
      'Cari mitra, lalu pilih layanannya.',
      'Isi jadwal dan pekerjaan, lalu kirim permintaan harga.',
      'Setujui harga di tab "Layanan" pada permintaan. Booking dibuat otomatis.',
      'Pantau pekerjaan di menu Layanan, "Booking".',
    ],
  },
  {
    title: 'Chat',
    to: '/app/buyer/chats',
    steps: [
      'Buka permintaan yang sudah punya penawaran, lalu tab "Chat".',
      'Buat grup chat untuk transaksi itu.',
      'Grup dengan pesan baru ditandai beserta jumlahnya.',
    ],
  },
  {
    title: 'Mutu dan kontribusi',
    to: '/app/buyer/requests',
    steps: [
      'Buka permintaan.',
      'Tekan "Kontribusi pemasok" untuk melihat pasokan tiap pemasok.',
      'Tekan "Bukti mutu" untuk melihat hasil pemeriksaan.',
    ],
  },
  {
    title: 'Riwayat dan ulasan',
    to: '/app/buyer/history',
    steps: [
      'Buka "Riwayat" untuk transaksi yang selesai atau dibatalkan.',
      'Tekan "Tinjau ulasan" pada peringatan di atas daftar.',
      'Pilih bintang, tulis pesan bila perlu, lalu kirim.',
    ],
  },
  {
    title: 'Alamat tersimpan',
    to: '/app/profile',
    steps: [
      'Buka "Profil", bagian "Alamat pengiriman".',
      'Tekan "Tambah alamat" dan simpan.',
      'Pilih "Jadikan utama" agar otomatis terpasang di permintaan baru.',
    ],
  },
]

/* konten panduan pemasok */
const SUPPLIER_TOPICS = [
  {
    title: 'Cari permintaan',
    to: '/app/supplier/requests',
    steps: [
      'Ketik judul, atau buka "Filter" untuk memilih wilayah dan jumlah.',
      'Buka permintaan untuk melihat kebutuhan yang tersisa dan deadline.',
      'Periksa rating buyer sebelum mengajukan.',
    ],
  },
  {
    title: 'Ajukan kontribusi',
    to: '/app/supplier/requests',
    steps: [
      'Buka permintaan yang sesuai.',
      'Isi jumlah dan harga per kg.',
      'Tekan "Ajukan kontribusi".',
      'Setelah buyer menyetujui, tekan "Konfirmasi komitmen".',
    ],
  },
  {
    title: 'Ubah jumlah atau harga',
    to: '/app/supplier/contributions',
    steps: [
      'Buka kontribusi, lalu "Ubah jumlah atau harga".',
      'Isi nilai baru dan kirim. Buyer mendapat notifikasi.',
      'Nilai lama berlaku sampai buyer menerima perubahan.',
    ],
  },
  {
    title: 'Batch dan mutu',
    to: '/app/supplier/batches',
    steps: [
      'Batch muncul setelah pasokan Anda diterima.',
      'Buka batch untuk melihat jumlah lolos dan ditolak.',
      'Lihat catatan dan foto pemeriksaan.',
    ],
  },
  {
    title: 'Chat',
    to: '/app/supplier/chats',
    steps: [
      'Grup chat dibuat oleh buyer untuk satu permintaan.',
      'Grup dengan pesan baru ditandai beserta jumlahnya.',
    ],
  },
  {
    title: 'Riwayat dan ulasan',
    to: '/app/supplier/history',
    steps: [
      'Buka "Riwayat" untuk transaksi yang sudah ditutup.',
      'Pilih bintang untuk menilai buyer, lalu kirim.',
    ],
  },
]

/* konten panduan mitra layanan */
const PROVIDER_TOPICS = [
  {
    title: 'Kirim penawaran harga',
    to: '/app/provider/requests',
    steps: [
      'Buka "Permintaan layanan", tab "Perlu tindakan".',
      'Pilih permintaan dan periksa jadwal serta lokasinya.',
      'Isi harga, jadwal, dan ruang lingkup, lalu tekan "Kirim penawaran".',
      'Bila tidak sanggup, tekan "Tolak penugasan".',
    ],
  },
  {
    title: 'Menjalankan booking',
    to: '/app/provider/bookings',
    steps: [
      'Booking muncul setelah pembeli menerima penawaran Anda.',
      'Tekan "Mulai pekerjaan" saat mulai.',
      'Isi laporan pekerjaan, lalu tekan "Kirim laporan".',
      'Tekan "Tandai selesai" untuk menutup booking.',
    ],
  },
  {
    title: 'Chat',
    to: '/app/provider/chats',
    steps: [
      'Grup chat dibuat oleh pembeli untuk satu transaksi.',
      'Grup dengan pesan baru ditandai beserta jumlahnya.',
    ],
  },
  {
    title: 'Riwayat dan rating',
    to: '/app/provider/history',
    steps: [
      'Buka "Riwayat" untuk booking yang selesai atau dibatalkan.',
      'Lihat rating dan pesan dari pembeli.',
    ],
  },
]

const auth = useAuthStore()
/* role tanpa panduan jatuh ke versi buyer */
const GUIDES = {
  buyer: { name: 'pembeli', topics: BUYER_TOPICS },
  supplier: { name: 'pemasok', topics: SUPPLIER_TOPICS },
  service_provider: { name: 'mitra layanan', topics: PROVIDER_TOPICS },
}
const guide = computed(() => GUIDES[auth.role as keyof typeof GUIDES] ?? GUIDES.buyer)
const topics = computed(() => guide.value.topics)
const router = useRouter()
const dialog = ref<HTMLDialogElement | null>(null)
const open = ref(false)
const index = ref(0)
const topic = computed(() => topics.value[index.value]!)

/* render isi dulu baru showModal */
async function show() {
  open.value = true
  await nextTick()
  dialog.value?.showModal?.()
}

function close() {
  dialog.value?.close?.()
  open.value = false
}

/* tutup dialog lalu lompat ke halaman topik */
function visit() {
  const { to } = topic.value
  close()
  void router.push(to)
}
</script>

<template>
  <button
    type="button"
    class="flex items-center gap-1.5 rounded-full p-1.5 text-sm font-semibold text-muted transition-colors hover:bg-surface-muted hover:text-primary active:bg-border"
    aria-haspopup="dialog"
    @click="show"
  >
    <BookOpen class="size-5" aria-hidden="true" />
    <span class="max-sm:sr-only">Panduan</span>
  </button>

  <dialog
    ref="dialog"
    class="m-auto w-[min(44rem,calc(100vw-2rem))] rounded-xl border border-border bg-surface p-0 text-text shadow-lift backdrop:bg-text/40"
    aria-labelledby="guide-title"
    @cancel.prevent="close"
    @click.self="close"
  >
    <!-- isi baru dirender saat dialog dibuka -->
    <div v-if="open">
      <div class="flex items-center justify-between border-b border-border px-5 py-3">
        <h2 id="guide-title" class="font-display text-lg font-bold">Panduan {{ guide.name }}</h2>
        <button type="button" class="rounded-md p-1.5 hover:bg-surface-muted" aria-label="Tutup panduan" @click="close">
          <X class="size-5" aria-hidden="true" />
        </button>
      </div>
      <div class="sm:grid sm:grid-cols-[14rem_1fr]">
        <!-- daftar topik (sidebar di desktop, chip di mobile) -->
        <ul class="flex flex-wrap gap-1 border-b border-border p-3 sm:block sm:space-y-1 sm:border-b-0 sm:border-r">
          <li v-for="(item, position) in topics" :key="item.title">
            <button
              type="button"
              class="w-full rounded-md px-3 py-2 text-left text-sm font-medium"
              :class="
                position === index
                  ? 'bg-primary-soft text-primary'
                  : 'text-muted-strong hover:bg-surface-muted hover:text-text'
              "
              :aria-current="position === index ? 'true' : undefined"
              @click="index = position"
            >
              {{ item.title }}
            </button>
          </li>
        </ul>
        <!-- langkah bernomor topik terpilih -->
        <div class="flex min-h-80 flex-col p-5">
          <h3 class="font-display text-base font-bold">{{ topic.title }}</h3>
          <ol class="mt-4 flex-1 space-y-3 text-sm">
            <li v-for="(step, number) in topic.steps" :key="step" class="flex gap-3">
              <span
                class="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-white"
                aria-hidden="true"
              >
                {{ number + 1 }}
              </span>
              <span class="pt-0.5">{{ step }}</span>
            </li>
          </ol>
          <button type="button" class="btn btn-primary mt-5 self-end" @click="visit">Buka halaman</button>
        </div>
      </div>
    </div>
  </dialog>
</template>
