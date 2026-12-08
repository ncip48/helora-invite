import type { InvitationRenderData } from '../types/render'

/** Gambar placeholder berupa SVG data-URI: preview tidak bergantung pada storage. */
const svg = (c1: string, c2: string, _label: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1000" viewBox="0 0 800 1000"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><rect width="800" height="1000" fill="url(#g)"/><circle cx="560" cy="300" r="190" fill="#ffffff" fill-opacity="0.12"/><circle cx="250" cy="720" r="260" fill="#000000" fill-opacity="0.08"/></svg>`)}`

const partner = (fullName: string, nickname: string, father: string, mother: string, order: number, ig: string) => ({
  fullName, nickname, fatherName: father, motherName: mother, childOrder: order, instagram: ig, photoUrl: null
})

/** Tanggal acara selalu ±90 hari dari sekarang agar hitung mundur di preview terlihat hidup. */
export function buildPreviewData(): InvitationRenderData {
  const d = new Date(Date.now() + 90 * 86_400_000)
  const date = d.toISOString().slice(0, 10)
  const photos = [['#c9a46a', '#7a5a3a', 'Prewedding 1'], ['#9fb4c7', '#3b5a78', 'Prewedding 2'], ['#d9a5a0', '#8a4b52', 'Prewedding 3'], ['#a9c2a1', '#4a6b48', 'Prewedding 4'], ['#c7b3d9', '#5e4a7a', 'Prewedding 5'], ['#e2c28f', '#9a6a2f', 'Prewedding 6']] as const
  return {
    title: 'Pernikahan Andika & Sarah', slug: 'contoh', status: 'DRAFT', coupleNames: 'Andika & Sarah',
    couple: {
      introduction: 'Dengan memohon rahmat dan ridho Allah SWT, kami mengundang Bapak/Ibu/Saudara/i untuk hadir dan memberikan doa restu di hari bahagia kami.',
      quote: 'Dan di antara tanda-tanda kekuasaan-Nya ialah Dia menciptakan untukmu pasangan hidup dari jenismu sendiri, agar kamu merasa tenteram kepadanya.',
      groom: partner('Andika Pratama', 'Andika', 'Bapak Hendra', 'Ibu Ratna', 1, 'andika.pratama'),
      bride: partner('Sarah Kusuma', 'Sarah', 'Bapak Wahyu', 'Ibu Lestari', 2, 'sarah.kusuma')
    },
    events: [
      { id: 'e1', name: 'Akad Nikah', date, startTime: '09:00', endTime: '10:00', timezone: 'Asia/Jakarta', venueName: 'Masjid Al-Ikhlas', address: 'Jl. Merdeka No. 10, Bandung', mapsUrl: 'https://maps.google.com/?q=Bandung', latitude: null, longitude: null, description: 'Mohon hadir tepat waktu.', sortOrder: 0 },
      { id: 'e2', name: 'Resepsi', date, startTime: '11:00', endTime: '14:00', timezone: 'Asia/Jakarta', venueName: 'Gedung Serbaguna Pelangi', address: 'Jl. Asia Afrika No. 25, Bandung', mapsUrl: 'https://maps.google.com/?q=Bandung', latitude: null, longitude: null, description: null, sortOrder: 1 }
    ],
    gallery: photos.map(([a, b, l], i) => ({ id: `g${i}`, url: svg(a, b, l), width: 800, height: 600, altText: l, sortOrder: i, isCover: i === 0, sizeBytes: 0 })),
    stories: [
      { id: 's1', title: 'Pertama Bertemu', description: 'Kami bertemu di sebuah acara kampus. Obrolan singkat yang tak disangka menjadi awal segalanya.', date: '2019-03-14', imageUrl: null, sortOrder: 0 },
      { id: 's2', title: 'Lamaran', description: 'Di bawah langit senja, Andika memberanikan diri melamar Sarah di hadapan keluarga.', date: '2026-08-02', imageUrl: null, sortOrder: 1 }
    ],
    gifts: [
      { id: 'k1', type: 'BANK', provider: 'BCA', accountNumber: '1234567890', accountHolder: 'Andika Pratama', description: null, address: null, sortOrder: 0 },
      { id: 'k2', type: 'EWALLET', provider: 'GoPay', accountNumber: '081234567890', accountHolder: 'Sarah Kusuma', description: null, address: null, sortOrder: 1 }
    ],
    music: null, guestName: 'Tamu Undangan', guestToken: null
  }
}
