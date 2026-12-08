/** Teks khas tiap "rasa" renderer (Classic vs Modern). Struktur & varian layout dipakai bersama. */
export type Flavor = 'classic' | 'modern'
export const FLAVOR_COPY = {
  classic: {
    coverEyebrow: 'The Wedding of', coverGlyph: true, coupleEyebrow: 'Bismillahirrahmanirrahim', coupleTitle: 'Mempelai', ampersand: true,
    closingText: 'Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.', closingGlyph: true
  },
  modern: {
    coverEyebrow: 'Kami akan menikah', coverGlyph: false, coupleEyebrow: 'Mempelai', coupleTitle: 'Dua cerita, satu langkah.', ampersand: false,
    closingText: 'Terima kasih atas doa dan kehadiran Anda di hari bahagia kami.', closingGlyph: false
  }
} as const satisfies Record<Flavor, Record<string, string | boolean>>
