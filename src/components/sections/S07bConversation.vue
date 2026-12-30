<script setup lang="ts">
/** Section landing soal chat dan pesanan: mockup HP statis plus dua kartu ilustrasi. */
import { content } from '../../content/landing'

const copy = content.conversation

/* Percakapan dummy buat mockup, tone 'b' cuma buat bedain warna nama. */
const messages = [
  { side: 'me', time: '09.12', text: 'Saya butuh 1.000 kg cabai merah.' },
  { side: 'them', name: 'Petani A', tone: '', time: '09.13', text: 'Siap, saya bisa isi 600 kg.' },
  { side: 'them', name: 'Petani B', tone: 'b', time: '09.13', text: 'Saya tambah 400 kg.' },
  { side: 'me', time: '09.14', text: 'Bisa dikirim minggu depan?' },
  { side: 'them', name: 'Petani A', tone: '', time: '09.15', text: 'Bisa, kita atur jadwalnya.' },
]
</script>

<template>
  <section id="conversation" class="ks">
    <h2 class="ks-title" data-reveal>{{ copy.h2 }}</h2>

    <div class="ks-grid">
      <!-- Chat card -->
      <article class="ks-card ks-chat" data-reveal>
        <div class="ks-copy">
          <h3>{{ copy.chat.title }}</h3>
          <p style="margin-bottom: 8px">{{ copy.chat.lead }}</p>
          <ol class="ks-steps">
            <li v-for="step in copy.chat.steps" :key="step.title">
              <div>
                <b>{{ step.title }}</b>
                {{ step.body }}
              </div>
            </li>
          </ol>
          <a class="ks-btn" href="#join">{{ copy.chat.cta }}</a>
        </div>

        <div class="ks-phone" aria-label="Contoh percakapan dengan kelompok tani">
          <header class="ks-head">
            <b class="ks-ava" aria-hidden="true">SM</b>
            <div>
              <strong>{{ copy.chat.group }}</strong>
              <small :title="copy.chat.members">{{ copy.chat.members }}</small>
            </div>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="#10231a" style="flex: none" aria-hidden="true">
              <circle cx="12" cy="5" r="2" />
              <circle cx="12" cy="12" r="2" />
              <circle cx="12" cy="19" r="2" />
            </svg>
          </header>

          <div class="ks-msgs">
            <span v-for="(message, index) in messages" :key="index" :class="[message.side === 'me' && 'me', message.tone === 'b' && 'b']">
              <em v-if="message.side === 'them'">{{ message.name }}</em>
              {{ message.text }}
              <time>{{ message.time }}</time>
            </span>
          </div>

          <div class="ks-input" aria-hidden="true">
            <span>Tulis pesan</span>
            <i>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M22 2 11 13" />
                <path d="M22 2 15 22l-4-9-9-4z" />
              </svg>
            </i>
          </div>
        </div>
      </article>

      <!-- Orders card -->
      <article class="ks-side" data-reveal>
        <h3>{{ copy.orders.title }}</h3>
        <p>{{ copy.orders.lead }}</p>
        <div class="ks-art">
          <img src="/landing/penawaran-crop.webp" alt="Daftar penawaran yang disetujui dan truk yang mengirim hasil panen" loading="lazy" />
        </div>
      </article>

      <!-- Partners card -->
      <article class="ks-side" data-reveal>
        <h3>{{ copy.partners.title }}</h3>
        <p>{{ copy.partners.lead }}</p>
        <div class="ks-art">
          <img src="/landing/mitra_lock-crop.webp" alt="Petani menunjukkan profil terverifikasi kepada pembeli" loading="lazy" />
        </div>
      </article>
    </div>
  </section>
</template>

<style scoped>
/* Token warna lokal section ini. */
.ks {
  --ink: #10231a;
  --primary: #166534;
  --muted: #55675d;
  padding: clamp(40px, 7vw, 96px) 20px;
  font-family: var(--font-display);
  color: var(--ink);
}
/* Reset kecil, scoped di section aja. */
.ks * {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}
.ks h2,
.ks h3 {
  font-weight: 700;
  line-height: 1.15;
  letter-spacing: -0.025em;
}
.ks-title {
  font-size: clamp(30px, 4.4vw, 48px);
  text-align: center;
  max-width: 18em;
  margin: 0 auto 40px;
  text-wrap: balance;
}
.ks h3 {
  font-size: 21px;
  margin-bottom: 10px;
}
.ks p {
  font-size: 14px;
  line-height: 1.6;
  color: var(--muted);
  max-width: 44ch;
}

/* Grid 2 kolom, kartu chat makan full row. */
.ks-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  max-width: 1160px;
  margin: auto;
}
.ks-card {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  min-height: 0;
  padding: 22px;
  background: #fff;
  border-radius: 20px;
  border: 1px solid #e3ece6;
}
.ks-chat {
  grid-column: 1 / -1;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
  padding: 28px;
  min-height: 400px;
  color: #fff;
  background: radial-gradient(circle at 85% 20%, rgba(190, 242, 100, 0.3), transparent 55%),
    linear-gradient(145deg, #166534 35%, #0f4a26);
  border: 0;
}
/* Motif lingkaran konsentris di pojok, di-mask biar memudar. */
.ks-chat::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  background-image: repeating-radial-gradient(circle at 100% 0, transparent 0 27px, rgba(255, 255, 255, 0.12) 27px 28px);
  -webkit-mask-image: linear-gradient(225deg, #000, transparent 75%);
  mask-image: linear-gradient(225deg, #000, transparent 75%);
}
.ks-chat h3 {
  color: #fff;
}
.ks-chat p {
  color: #d7eadd;
  max-width: 32ch;
}

.ks-copy {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  padding-bottom: 28px;
}
/* Stepper bernomor pakai CSS counter. */
.ks-steps {
  list-style: none;
  counter-reset: s;
  display: grid;
  gap: 18px;
  margin: 26px 0;
  font-size: 13px;
  line-height: 1.5;
  color: #d7eadd;
}
.ks-steps li {
  counter-increment: s;
  display: flex;
  gap: 12px;
  position: relative;
}
.ks-steps li::before {
  content: counter(s);
  flex: 0 0 28px;
  height: 28px;
  border-radius: 50%;
  background: #bef264;
  color: #10391f;
  font-weight: 700;
  display: grid;
  place-items: center;
}
/* Garis penghubung antar step. */
.ks-steps li:not(:last-child)::after {
  content: '';
  position: absolute;
  left: 13.5px;
  top: 30px;
  bottom: -16px;
  width: 1px;
  background: rgba(255, 255, 255, 0.3);
}
.ks-steps b {
  display: block;
  color: #fff;
  font-size: 14px;
}
.ks-btn {
  margin-top: auto;
  display: inline-block;
  background: #fff;
  color: var(--primary);
  text-decoration: none;
  font-weight: 600;
  font-size: 14px;
  padding: 13px 24px;
  border-radius: 12px;
  transition: filter 200ms ease;
}
.ks-btn:hover {
  filter: brightness(0.95);
}
.ks-btn:focus-visible {
  outline: 2px solid #fff;
  outline-offset: 3px;
}

/* Phone */
.ks-phone {
  align-self: end;
  justify-self: center;
  width: 100%;
  max-width: 380px;
  height: 470px;
  margin-bottom: -34px;
  border: 7px solid var(--ink);
  border-bottom: 0;
  border-radius: 34px 34px 0 0;
  background: #eaf2ec;
  color: var(--ink);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  transform: rotate(3deg);
  transform-origin: bottom;
  font-size: 11.5px;
  line-height: 1.4;
}
/* Header chat di mockup. */
.ks-head {
  display: flex;
  align-items: center;
  gap: 10px;
  background: #fff;
  padding: 14px 12px 11px;
  border-bottom: 1px solid #dbe7df;
}
.ks-head > div {
  min-width: 0;
  flex: 1;
}
.ks-head strong {
  display: block;
  font-size: 11.5px;
  line-height: 1.3;
  color: var(--ink);
}
.ks-head small {
  display: block;
  font-size: 10.5px;
  color: var(--primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.ks-ava {
  position: relative;
  flex: 0 0 38px;
  height: 38px;
  border-radius: 50%;
  background: linear-gradient(135deg, #bef264, #4ade80);
  color: #10391f;
  display: grid;
  place-items: center;
  font-size: 13px;
}
/* Titik hijau online. */
.ks-ava::after {
  content: '';
  position: absolute;
  right: 0;
  bottom: 0;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #22c55e;
  border: 2px solid #fff;
}
/* Bubble chat, nempel ke bawah kayak app chat asli. */
.ks-msgs {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  gap: 7px;
  padding: 10px;
}
.ks-msgs span {
  background: #fff;
  padding: 7px 10px;
  border-radius: 4px 14px 14px 14px;
  max-width: 85%;
  align-self: flex-start;
}
.ks-msgs span.me {
  background: var(--primary);
  color: #fff;
  align-self: flex-end;
  border-radius: 14px 4px 14px 14px;
}
.ks-msgs em {
  display: block;
  font-style: normal;
  font-weight: 700;
  font-size: 10px;
  color: var(--primary);
}
.ks-msgs span.b em {
  color: #9a5b00;
}
.ks-msgs time {
  display: block;
  text-align: right;
  font-size: 9px;
  opacity: 0.7;
}
/* Input palsu, padding bawah gede karena HP-nya sengaja kepotong. */
.ks-input {
  display: flex;
  gap: 8px;
  align-items: center;
  padding: 9px 10px 48px;
  background: #fff;
}
.ks-input span {
  flex: 1;
  background: #f0f4f1;
  border-radius: 99px;
  padding: 8px 12px;
  color: var(--muted);
}
.ks-input i {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: var(--primary);
  color: #fff;
  display: grid;
  place-items: center;
}

/* Kolom samping tanpa bingkai: teks dan ilustrasi menyatu dengan latar section */
.ks-side {
  display: flex;
  flex-direction: column;
  padding: 24px 6px 0;
}
.ks-art {
  margin-top: auto;
  padding-top: 8px;
}
.ks-art img {
  display: block;
  width: 100%;
  aspect-ratio: 8 / 5;
  object-fit: cover;
  /* latar pucat gambar dilebur dengan warna section, tepinya dipudarkan */
  filter: brightness(1.03);
  mix-blend-mode: multiply;
  mask-image: linear-gradient(to right, transparent, #000 12%, #000 88%, transparent),
    linear-gradient(transparent, #000 18%, #000 88%, transparent);
  mask-composite: intersect;
}

/* Responsive */
@media (max-width: 640px) {
  .ks-grid {
    grid-template-columns: 1fr;
  }
  .ks-chat {
    grid-template-columns: 1fr;
    padding: 24px;
    min-height: 0;
  }
  .ks-copy {
    padding-bottom: 0;
  }
  .ks-btn {
    margin-top: 20px;
  }
}
</style>
