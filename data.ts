import { Category, Coupon, Product, Review, Slide, StoreConfig } from './types';
import heroFreshGrocery from './src/assets/images/hero_fresh_grocery_1798071178825.jpg';
import heroOffersBundle from './src/assets/images/hero_offers_bundle_1798071178874.jpg';
import heroOrganicProduce from './src/assets/images/hero_organic_produce_1798071179723.jpg';
import catRiceGrains from './src/assets/images/cat_rice_grains_1798071179818.jpg';
import catOilPantry from './src/assets/images/cat_oil_pantry_1798071179315.jpg';
import catFreshProduce from './src/assets/images/cat_fresh_produce_1798071180432.jpg';

export const STORE_MEDIA = {
  heroFreshGrocery,
  heroOffersBundle,
  heroOrganicProduce,
  catRiceGrains,
  catOilPantry,
  catFreshProduce
};

// Note: Empty string for secondary categories tells ProductImage to render
// a crisp, bespoke botanical/editorial studio visual (zero fragile external URLs!).
export const INITIAL_PRODUCTS: Product[] = [
  // --- চাল (RICE) ---
  {
    id: 'rice_miniket',
    name: 'মিনিকেট চাল (১ কেজি)',
    price: 68,
    unit: 'কেজি',
    category: Category.RICE,
    image: catRiceGrains,
    description: 'উন্নত মানের পরিষ্কার ও ঝকঝকে মিনিকেট চাল।',
    stock: 100
  },
  {
    id: 'rice_basmati',
    name: 'বাসমতি চাল (১ কেজি)',
    price: 220,
    originalPrice: 250,
    unit: 'কেজি',
    category: Category.RICE,
    image: catRiceGrains,
    description: 'দারুণ সুগন্ধি এবং লম্বা দানার প্রিমিয়াম বাসমতি চাল।',
    stock: 50,
    isOffer: true
  },
  {
    id: 'rice_nazirshail',
    name: 'নাজিরশাইল চাল (১ কেজি)',
    price: 75,
    unit: 'কেজি',
    category: Category.RICE,
    image: catRiceGrains,
    description: 'চিকন ও ঝরঝরে ভাতের জন্য সুপরিচিত নাজিরশাইল চাল।',
    stock: 120
  },
  {
    id: 'rice_kataribhog',
    name: 'কাটারিভোগ চাল (১ কেজি)',
    price: 90,
    unit: 'কেজি',
    category: Category.RICE,
    image: catRiceGrains,
    description: 'দিনাজপুরের ঐতিহ্যবাহী সুস্বাদু ও সুগন্ধি কাটারিভোগ চাল।',
    stock: 80
  },
  {
    id: 'rice_chinigura',
    name: 'চিনিগুঁড়া পোলাও চাল (১ কেজি)',
    price: 140,
    unit: 'কেজি',
    category: Category.RICE,
    image: catRiceGrains,
    description: 'পোলাও, বিরিয়ানি ও পায়েসের জন্য সুগন্ধি চিনিগুঁড়া চাল।',
    stock: 60
  },

  // --- তেল (OIL) ---
  {
    id: 'oil_rupchanda_2l',
    name: 'রূপচাঁদা সয়াবিন তেল (২ লিটার)',
    price: 380,
    originalPrice: 410,
    unit: 'বোতল',
    category: Category.OIL,
    image: catOilPantry,
    description: 'ভিটামিন এ সমৃদ্ধ খাঁটি সয়াবিন তেল।',
    stock: 50,
    isOffer: true
  },
  {
    id: 'oil_bashundhara_1l',
    name: 'বসুন্ধরা সয়াবিন তেল (১ লিটার)',
    price: 190,
    unit: 'বোতল',
    category: Category.OIL,
    image: catOilPantry,
    description: 'শতভাগ বিশুদ্ধ ও স্বাস্থ্যসম্মত সয়াবিন তেল।',
    stock: 80
  },
  {
    id: 'oil_mustard_500ml',
    name: 'রাঁধুনী খাঁটি সরিষার তেল (৫০০ মিলি)',
    price: 120,
    unit: 'বোতল',
    category: Category.OIL,
    image: catOilPantry,
    description: 'ঝাঁঝালো ও খাঁটি সরিষার তেল, রান্নায় আনে ঐতিহ্যবাহী স্বাদ।',
    stock: 70
  },
  {
    id: 'oil_coconut_400ml',
    name: 'খাঁটি নারিকেল তেল (৪০০ মিলি)',
    price: 260,
    unit: 'বোতল',
    category: Category.OIL,
    image: catOilPantry,
    description: 'চুলের পুষ্টি ও যত্নে শতভাগ খাঁটি নারিকেল তেল।',
    stock: 40
  },
  {
    id: 'oil_olive_500ml',
    name: 'এক্সট্রা ভার্জিন অলিভ অয়েল (৫০০ মিলি)',
    price: 650,
    unit: 'বোতল',
    category: Category.OIL,
    image: catOilPantry,
    description: 'হৃদবান্ধব এবং রান্নায় ব্যবহারের জন্য সেরা এক্সট্রা ভার্জিন অলিভ অয়েল।',
    stock: 30
  },

  // --- শাক-সবজি (VEGETABLES) ---
  {
    id: 'veg_potato_red',
    name: 'দেশি লাল আলু (১ কেজি)',
    price: 55,
    unit: 'কেজি',
    category: Category.VEGETABLES,
    image: catFreshProduce,
    description: 'ক্ষেত থেকে তোলা একদম তাজা ও পুষ্টিকর লাল আলু।',
    stock: 200
  },
  {
    id: 'veg_tomato',
    name: 'তাজা লাল টমেটো (১ কেজি)',
    price: 100,
    unit: 'কেজি',
    category: Category.VEGETABLES,
    image: catFreshProduce,
    description: 'তাজা ও পুষ্টিকর লাল টমেটো, সালাদ ও রান্নার জন্য দারুণ।',
    stock: 80
  },
  {
    id: 'veg_onion',
    name: 'দেশি পেঁয়াজ (১ কেজি)',
    price: 85,
    unit: 'কেজি',
    category: Category.VEGETABLES,
    image: catFreshProduce,
    description: 'রান্নার স্বাদ বাড়াতে চমৎকার ঝাঁঝালো দেশি পেঁয়াজ।',
    stock: 150
  },
  {
    id: 'veg_chili',
    name: 'কাঁচা মরিচ (২৫০ গ্রাম)',
    price: 40,
    unit: 'প্যাকেট',
    category: Category.VEGETABLES,
    image: catFreshProduce,
    description: 'তাজা ও ঝাল কাঁচা মরিচ।',
    stock: 100
  },
  {
    id: 'veg_garlic',
    name: 'তাজা দেশি রসুন (১ কেজি)',
    price: 160,
    unit: 'কেজি',
    category: Category.VEGETABLES,
    image: catFreshProduce,
    description: 'রান্নায় সুগন্ধ ও পুষ্টির জন্য দেশি রসুন।',
    stock: 90
  },

  // --- ফল (FRUITS) ---
  {
    id: 'fruit_banana',
    name: 'সবরি কলা (১ ডজন)',
    price: 120,
    unit: 'ডজন',
    category: Category.FRUITS,
    image: 'studio:FRUITS',
    description: 'মিষ্টি ও সুস্বাদু সবরি কলা।',
    stock: 30
  },
  {
    id: 'fruit_malta',
    name: 'মিষ্টি মাল্টা (১ কেজি)',
    price: 220,
    unit: 'কেজি',
    category: Category.FRUITS,
    image: 'studio:FRUITS',
    description: 'রসালো ও ভিটামিন সি সমৃদ্ধ মিষ্টি মাল্টা।',
    stock: 50
  },
  {
    id: 'fruit_apple',
    name: 'ফুজি আপেল (১ কেজি)',
    price: 280,
    unit: 'কেজি',
    category: Category.FRUITS,
    image: 'studio:FRUITS',
    description: 'মচমচে এবং সুস্বাদু লাল ফুজি আপেল।',
    stock: 40
  },
  {
    id: 'fruit_dragon',
    name: 'তাজা ড্রাগন ফল (১ কেজি)',
    price: 320,
    originalPrice: 360,
    unit: 'কেজি',
    category: Category.FRUITS,
    image: 'studio:FRUITS',
    description: 'পুষ্টিগুণে ভরপুর চমৎকার গোলাপী ড্রাগন ফল।',
    stock: 25,
    isOffer: true
  },
  {
    id: 'fruit_papaya',
    name: 'পাকা পেঁপে (১ পিস)',
    price: 90,
    unit: 'পিস',
    category: Category.FRUITS,
    image: 'studio:FRUITS',
    description: 'মিষ্টি ও হজমে সাহায্যকারী পাকা পেঁপে।',
    stock: 35
  },

  // --- নাস্তা (SNACKS) ---
  {
    id: 'snack_chanachur',
    name: 'প্রাণ চানাচুর (১৫০ গ্রাম)',
    price: 45,
    unit: 'প্যাকেট',
    category: Category.SNACKS,
    image: 'studio:SNACKS',
    description: 'মচমচে এবং ঝাল চানাচুর।',
    stock: 100
  },
  {
    id: 'snack_toast',
    name: 'বনফুল টোস্ট বিস্কুট (৩৫০ গ্রাম)',
    price: 75,
    unit: 'প্যাকেট',
    category: Category.SNACKS,
    image: 'studio:SNACKS',
    description: 'চা দিয়ে খাওয়ার জন্য অত্যন্ত মচমচে টোস্ট বিস্কুট।',
    stock: 60
  },
  {
    id: 'snack_noodles',
    name: 'কোকোলা নুডলস (৮ প্যাক)',
    price: 110,
    unit: 'প্যাকেট',
    category: Category.SNACKS,
    image: 'studio:SNACKS',
    description: 'বাচ্চাদের পছন্দের ঝটপট মজাদার এগ নুডলস।',
    stock: 80
  },
  {
    id: 'snack_dano_milk',
    name: 'ডানো গুঁড়ো দুধ (৫০০ গ্রাম)',
    price: 440,
    originalPrice: 475,
    unit: 'প্যাকেট',
    category: Category.SNACKS,
    image: 'studio:SNACKS',
    description: 'চা, মিষ্টি ও সাধারণ পানের জন্য ফুল ক্রিম গুঁড়ো দুধ।',
    stock: 45,
    isOffer: true
  },
  {
    id: 'snack_tea',
    name: 'ইস্পাহানি মির্জাপুর চা পাতা (৪০০ গ্রাম)',
    price: 165,
    unit: 'প্যাকেট',
    category: Category.SNACKS,
    image: 'studio:SNACKS',
    description: 'সতেজ ও সুগন্ধি কড়া লিকারের সেরা ব্লেন্ড চা পাতা।',
    stock: 90
  },

  // --- পানীয় (BEVERAGES) ---
  {
    id: 'bev_cola',
    name: 'কোকা-কোলা (৫০০ মিলি)',
    price: 40,
    unit: 'বোতল',
    category: Category.BEVERAGES,
    image: 'studio:BEVERAGES',
    description: 'ঠান্ডা রিফ্রেশিং পানীয়।',
    stock: 80
  },
  {
    id: 'bev_sprite',
    name: 'স্প্রাইট (৫০০ মিলি)',
    price: 40,
    unit: 'বোতল',
    category: Category.BEVERAGES,
    image: 'studio:BEVERAGES',
    description: 'লেমন স্বাদের দুর্দান্ত রিফ্রেশিং পানীয়।',
    stock: 75
  },
  {
    id: 'bev_mango_juice',
    name: 'প্রাণ ফ্রুটো ম্যাঙ্গো জুস (১ লিটার)',
    price: 95,
    unit: 'বোতল',
    category: Category.BEVERAGES,
    image: 'studio:BEVERAGES',
    description: 'পাকা আমের সুস্বাদু ও রিফ্রেশিং ফলের জুস।',
    stock: 50
  },
  {
    id: 'bev_coffee',
    name: 'নেসকেফে ক্লাসিক কফি (৫০ গ্রাম)',
    price: 220,
    unit: 'জার',
    category: Category.BEVERAGES,
    image: 'studio:BEVERAGES',
    description: 'সকালকে চাঙ্গা করতে সুগন্ধি ইনস্ট্যান্ট ব্ল্যাক কফি।',
    stock: 40
  },
  {
    id: 'bev_water',
    name: 'মাম মিনারেল ওয়াটার (২ লিটার)',
    price: 30,
    unit: 'বোতল',
    category: Category.BEVERAGES,
    image: 'studio:BEVERAGES',
    description: 'শতভাগ বিশুদ্ধ ও নিরাপদ মিনারেল ওয়াটার।',
    stock: 150
  },

  // --- গৃহস্থালি (HOUSEHOLD) ---
  {
    id: 'home_wheel',
    name: 'হুইল ডিটারজেন্ট পাউডার (৫০০ গ্রাম)',
    price: 60,
    unit: 'প্যাকেট',
    category: Category.HOUSEHOLD,
    image: 'studio:HOUSEHOLD',
    description: 'কাপড় সহজে পরিষ্কার ও উজ্জ্বল করার জন্য ডিটারজেন্ট।',
    stock: 100
  },
  {
    id: 'home_vim',
    name: 'ভিম লিকুইড ডিশওয়াশ (২৫০ মিলি)',
    price: 70,
    unit: 'বোতল',
    category: Category.HOUSEHOLD,
    image: 'studio:HOUSEHOLD',
    description: 'লেবুর সুগন্ধযুক্ত শক্তিশালী ডিশওয়াশ লিকুইড।',
    stock: 85
  },
  {
    id: 'home_soap',
    name: 'লাইফবয় সাবান (১০০ গ্রাম)',
    price: 50,
    unit: 'পিস',
    category: Category.HOUSEHOLD,
    image: 'studio:HOUSEHOLD',
    description: 'জীবাণুমুক্ত ও সুরক্ষিত ত্বকের জন্য অ্যান্টিব্যাকটেরিয়াল সাবান।',
    stock: 120
  },
  {
    id: 'home_harpic',
    name: 'হারপিক টয়লেট ক্লিনার (৭৫০ মিলি)',
    price: 175,
    unit: 'বোতল',
    category: Category.HOUSEHOLD,
    image: 'studio:HOUSEHOLD',
    description: 'দীর্ঘস্থায়ী পরিচ্ছন্নতা ও রোগজীবাণু ধ্বংসকারী।',
    stock: 60
  },
  {
    id: 'home_toothpaste',
    name: 'পেপসোডেন্ট টুথপেস্ট (২০০ গ্রাম)',
    price: 155,
    unit: 'প্যাকেট',
    category: Category.HOUSEHOLD,
    image: 'studio:HOUSEHOLD',
    description: 'দাঁত মজবুত ও নিশ্বাস সতেজ রাখার জন্য টুথপেস্ট।',
    stock: 70
  }
];

export const INITIAL_SLIDES: Slide[] = [
  {
    id: 'slide_1',
    image: heroFreshGrocery,
    title: 'টাটকা ও সতেজ বাজার, একদম ঘরের দরজায়',
    subtitle: 'বদলগাছীর বিশ্বস্ত অনলাইন গ্রোসরি শপ। অর্ডারের ১ ঘণ্টার মধ্যে দ্রুত হোম ডেলিভারি।',
    buttonText: 'বাজার শুরু করুন',
    sortOrder: 0
  },
  {
    id: 'slide_2',
    image: heroOffersBundle,
    title: 'সাপ্তাহিক প্যান্ট্রি সাশ্রয় অফার',
    subtitle: 'বাছাইকৃত চাল, খাঁটি সরিষার তেল ও নিত্যপণ্যে বিশেষ মূল্যছাড়।',
    buttonText: 'অফার দেখুন',
    sortOrder: 1
  },
  {
    id: 'slide_3',
    image: heroOrganicProduce,
    title: 'সুস্থ থাকুন, ভেজালমুক্ত পণ্য কিনুন',
    subtitle: 'সরাসরি স্থানীয় কৃষক ও বিশ্বস্ত সরবরাহকারীর কাছ থেকে সংগৃহীত।',
    buttonText: 'আমাদের সম্পর্কে',
    sortOrder: 2
  }
];

export const INITIAL_COUPONS: Coupon[] = [
  {
    id: 'coupon_samsul50',
    code: 'SAMSUL50',
    discountType: 'FIXED',
    discountValue: 50,
    minOrderAmount: 500,
    isActive: true
  },
  {
    id: 'coupon_welcome10',
    code: 'WELCOME10',
    discountType: 'PERCENTAGE',
    discountValue: 10,
    minOrderAmount: 300,
    isActive: true
  }
];

export const INITIAL_REVIEWS: Review[] = [
  {
    id: 'review_1',
    customerName: 'মোঃ রফিকুল ইসলাম',
    location: 'বদলগাছী সদর, নওগাঁ',
    rating: 5,
    comment: 'অর্ডার দেওয়ার ৪৫ মিনিটের মধ্যে একদম তাজা শাক-সবজি ও মিনিকেট চাল পেয়েছি। সেবার মানে আমি খুবই সন্তুষ্ট।',
    date: '2026-08-12',
    isApproved: true
  },
  {
    id: 'review_2',
    customerName: 'মোছাঃ নাসরিন সুলতানা',
    location: 'উপরিগ্রাম, বদলগাছী',
    rating: 5,
    comment: 'বদলগাছীতে এত পরিচ্ছন্ন ও দ্রুত অনলাইন গ্রোসরি সার্ভিস সত্যিই অসাধারণ। খাঁটি সরিষার তেল ও চিনিগুঁড়া চাল দারুণ ছিল।',
    date: '2026-08-18',
    isApproved: true
  },
  {
    id: 'review_3',
    customerName: 'কামরুল হাসান',
    location: 'হাটশোভা, বদলগাছী',
    rating: 5,
    comment: 'বাজারের সঠিক দামে বাসায় বসে ক্যাশ অন ডেলিভারিতে পণ্য পাওয়া যায়। কোনো বাড়তি ঝামেলা নেই।',
    date: '2026-08-22',
    isApproved: true
  }
];

export const INITIAL_STORE_CONFIG: StoreConfig = {
  storeName: "সামসুল'স গ্রোসরি",
  phone: '০১৭০০-০০০০০০',
  whatsapp: '01700000000',
  address: 'বদলগাছী সদর বাজার, নওগাঁ',
  deliveryFee: 30,
  freeDeliveryMin: 1000,
  announcementText: '১,০০০ টাকার বেশি কেনাকাটায় বদলগাছী সদরে ফ্রি হোম ডেলিভারি।',
  isAnnouncementActive: true
};
