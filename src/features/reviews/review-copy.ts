import type { ReviewSentimentLabel, ReviewTag } from '#/lib/api/reviews'

export type ReviewLocale = 'id' | 'en'

export const REVIEW_TAGS: readonly ReviewTag[] = [
  'slow_service',
  'tasty',
  'friendly_staff',
  'cold_food',
  'good_value',
  'cozy_place',
] as const

export const REVIEW_COPY = {
  en: {
    ctaTitle: 'How was your meal?',
    ctaSubtitle:
      'Tap a star. It takes less than a minute and helps our kitchen get better.',
    maybeLater: 'Maybe Later',
    alreadyReviewedBadge: 'Review submitted',
    viewReview: 'View your review',
    yourReview: 'Your review',
    whatStoodOut: 'What stood out?',
    optional: 'Optional',
    tellUsMore: 'Tell us more',
    commentPlaceholder: 'Share what you liked or what we can improve...',
    privacyNote: 'No name or phone number needed',
    sendReview: 'Send Review',
    oneReviewPerOrder: 'One review per order',
    thanksTitle: 'Thanks for telling us',
    thanksSubtitle:
      'Your review was sent. Honest feedback helps our kitchen get better.',
    backToOrder: 'Back to Order',
    alreadyTitle: "You've already reviewed this order",
    alreadySubtitle:
      "Each order can get one review, so we keep it fair. Here's what you sent.",
    receivedByTeam: 'Received by the team',
    ratingLabels: {
      1: '1 of 5 · Poor',
      2: '2 of 5 · Not great',
      3: '3 of 5 · Okay',
      4: '4 of 5 · Good',
      5: '5 of 5 · Loved it',
    } as Record<number, string>,
    tags: {
      slow_service: 'Slow service',
      tasty: 'Tasty',
      friendly_staff: 'Friendly staff',
      cold_food: 'Cold food',
      good_value: 'Good value',
      cozy_place: 'Cozy place',
    } as Record<ReviewTag, string>,
    sentiments: {
      positive: 'Positive',
      neutral: 'Neutral',
      negative: 'Negative',
    } as Record<ReviewSentimentLabel, string>,
  },
  id: {
    ctaTitle: 'Bagaimana pengalaman makanmu?',
    ctaSubtitle:
      'Ketuk bintang. Cuma butuh kurang dari semenit dan membantu dapur kami jadi lebih baik.',
    maybeLater: 'Nanti Saja',
    alreadyReviewedBadge: 'Ulasan terkirim',
    viewReview: 'Lihat ulasanmu',
    yourReview: 'Ulasanmu',
    whatStoodOut: 'Apa yang paling berkesan?',
    optional: 'Opsional',
    tellUsMore: 'Ceritakan lebih lanjut',
    commentPlaceholder:
      'Bagikan apa yang kamu suka atau yang perlu kami perbaiki...',
    privacyNote: 'Tidak perlu nama atau nomor telepon',
    sendReview: 'Kirim Ulasan',
    oneReviewPerOrder: 'Satu ulasan per pesanan',
    thanksTitle: 'Terima kasih atas ulasanmu',
    thanksSubtitle:
      'Ulasanmu sudah diterima. Masukan jujur sangat membantu dapur kami berkembang.',
    backToOrder: 'Kembali ke Pesanan',
    alreadyTitle: 'Pesanan ini sudah pernah kamu ulas',
    alreadySubtitle:
      'Setiap pesanan hanya menerima satu ulasan agar tetap adil. Ini ulasan yang kamu kirim.',
    receivedByTeam: 'Diterima oleh tim restoran',
    ratingLabels: {
      1: '1 dari 5 · Sangat kurang',
      2: '2 dari 5 · Kurang memuaskan',
      3: '3 dari 5 · Cukup oke',
      4: '4 dari 5 · Enak & memuaskan',
      5: '5 dari 5 · Mantap sekali!',
    } as Record<number, string>,
    tags: {
      slow_service: 'Pelayanan lambat',
      tasty: 'Enak',
      friendly_staff: 'Staf ramah',
      cold_food: 'Makanan dingin',
      good_value: 'Harga pas',
      cozy_place: 'Tempat nyaman',
    } as Record<ReviewTag, string>,
    sentiments: {
      positive: 'Positif',
      neutral: 'Netral',
      negative: 'Negatif',
    } as Record<ReviewSentimentLabel, string>,
  },
} as const
