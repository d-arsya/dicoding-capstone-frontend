const unsplash = (photoId: string, width = 800, height = 640) =>
  `https://images.unsplash.com/${photoId}?auto=format&fit=crop&w=${width}&h=${height}&q=80`

export const catalogImages = {
  coffee: unsplash('photo-1495474472287-4d71bcdd2085'),
  latte: unsplash('photo-1650327930027-7f907c9ad6c6'),
  riceBowl: unsplash('photo-1547592180-85f173990554'),
  fries: unsplash('photo-1576107232684-1279f390859f'),
  dessert: unsplash('photo-1551024601-bec78aea704b'),
  avatar: unsplash('photo-1494790108377-be9c29b29330', 160, 160),
} as const

export const productFixtures = [
  {
    name: 'Es Kopi Karamel',
    price: 'Rp48.000',
    tag: 'Terlaris',
    imageSrc: catalogImages.latte,
    imageAlt: 'Ilustrasi es kopi karamel dari Unsplash',
  },
  {
    name: 'Rice Bowl Ayam',
    price: 'Rp42.000',
    tag: 'Pilihan koki',
    imageSrc: catalogImages.riceBowl,
    imageAlt: 'Ilustrasi rice bowl ayam dari Unsplash',
  },
  {
    name: 'Kentang Truffle',
    price: 'Rp32.000',
    imageSrc: catalogImages.fries,
    imageAlt: 'Ilustrasi kentang goreng dari Unsplash',
  },
] as const
