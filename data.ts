
import { Category, Product, Slide } from './types';

export const INITIAL_PRODUCTS: Product[] = [
  // --- চাল (RICE) ---
  {
    id: '1',
    name: 'মিনিকেট চাল (১ কেজি)',
    price: 68,
    unit: 'কেজি',
    category: Category.RICE,
    image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&q=80&w=400',
    description: 'উন্নত মানের পরিষ্কার ও ঝকঝকে মিনিকেট চাল।',
    stock: 100
  },
  {
    id: '1_2',
    name: 'বাসমতি চাল (১ কেজি)',
    price: 220,
    originalPrice: 250,
    unit: 'কেজি',
    category: Category.RICE,
    image: 'https://images.unsplash.com/photo-1536304997881-a372c179924b?auto=format&fit=crop&q=80&w=400',
    description: 'দারুণ সুগন্ধি এবং লম্বা দানার প্রিমিয়াম বাসমতি চাল।',
    stock: 50,
    isOffer: true
  },
  {
    id: '1_3',
    name: 'নাজিরশাইল চাল (১ কেজি)',
    price: 75,
    unit: 'কেজি',
    category: Category.RICE,
    image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&q=80&w=400',
    description: 'চিকন ও ঝরঝরে ভাতের জন্য সুপরিচিত নাজিরশাইল চাল।',
    stock: 120
  },
  {
    id: '1_4',
    name: 'কাটারিভোগ চাল (১ কেজি)',
    price: 90,
    unit: 'কেজি',
    category: Category.RICE,
    image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&q=80&w=400',
    description: 'দিনাজপুরের ঐতিহ্যবাহী সুস্বাদু ও সুগন্ধি কাটারিভোগ চাল।',
    stock: 80
  },
  {
    id: '1_5',
    name: 'চিনিগুঁড়া পোলাও চাল (১ কেজি)',
    price: 140,
    unit: 'কেজি',
    category: Category.RICE,
    image: 'https://images.unsplash.com/photo-1596560548464-f010549b84d7?auto=format&fit=crop&q=80&w=400',
    description: 'পোলাও, বিরিয়ানি ও পায়েসের জন্য সুগন্ধি চিনিগুঁড়া চাল।',
    stock: 60
  },

  // --- তেল (OIL) ---
  {
    id: '2',
    name: 'রূপচাঁদা সয়াবিন তেল (২ লিটার)',
    price: 380,
    originalPrice: 410,
    unit: 'বোতল',
    category: Category.OIL,
    image: 'https://images.unsplash.com/photo-1620706859477-e4abc8a7b2a7?auto=format&fit=crop&q=80&w=400',
    description: 'ভিটামিন এ সমৃদ্ধ খাঁটি সয়াবিন তেল।',
    stock: 50,
    isOffer: true
  },
  {
    id: '2_2',
    name: 'বসুন্ধরা সয়াবিন তেল (১ লিটার)',
    price: 190,
    unit: 'বোতল',
    category: Category.OIL,
    image: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&q=80&w=400',
    description: 'শতভাগ বিশুদ্ধ ও স্বাস্থ্যসম্মত সয়াবিন তেল।',
    stock: 80
  },
  {
    id: '2_3',
    name: 'রাঁধুনী খাঁটি সরিষার তেল (৫০০ মিলি)',
    price: 120,
    unit: 'বোতল',
    category: Category.OIL,
    image: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&q=80&w=400',
    description: 'ঝাঁঝালো ও খাঁটি সরিষার তেল, যা রান্নায় আনে ঐতিহ্যবাহী স্বাদ।',
    stock: 70
  },
  {
    id: '2_4',
    name: 'খাঁটি নারিকেল তেল (৪০০ মিলি)',
    price: 260,
    unit: 'বোতল',
    category: Category.OIL,
    image: 'https://images.unsplash.com/photo-1620706859477-e4abc8a7b2a7?auto=format&fit=crop&q=80&w=400',
    description: 'চুলের পুষ্টি ও যত্নে শতভাগ খাঁটি নারিকেল তেল।',
    stock: 40
  },
  {
    id: '2_5',
    name: 'এক্সট্রা ভার্জিন অলিভ অয়েল (৫০০ মিলি)',
    price: 650,
    unit: 'বোতল',
    category: Category.OIL,
    image: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&q=80&w=400',
    description: 'হৃদবান্ধব এবং রান্নায় ব্যবহারের জন্য সেরা এক্সট্রা ভার্জিন অলিভ অয়েল।',
    stock: 30
  },

  // --- শাক-সবজি (VEGETABLES) ---
  {
    id: '3',
    name: 'দেশি লাল আলু (১ কেজি)',
    price: 55,
    unit: 'কেজি',
    category: Category.VEGETABLES,
    image: 'https://images.unsplash.com/photo-1518977676601-b53f02bad67b?auto=format&fit=crop&q=80&w=400',
    description: 'ক্ষেত থেকে তোলা একদম তাজা ও পুষ্টিকর লাল আলু।',
    stock: 200
  },
  {
    id: '3_2',
    name: 'তাজা লাল টমেটো (১ কেজি)',
    price: 100,
    unit: 'কেজি',
    category: Category.VEGETABLES,
    image: 'https://images.unsplash.com/photo-1595855759920-86582396756a?auto=format&fit=crop&q=80&w=400',
    description: 'তাজা ও পুষ্টিকর লাল টমেটো, সালাদ ও রান্নার জন্য দারুণ।',
    stock: 80
  },
  {
    id: '3_3',
    name: 'দেশি পেঁয়াজ (১ কেজি)',
    price: 85,
    unit: 'কেজি',
    category: Category.VEGETABLES,
    image: 'https://images.unsplash.com/photo-1508747703725-719777637510?auto=format&fit=crop&q=80&w=400',
    description: 'রান্নার স্বাদ বাড়াতে চমৎকার ঝাঁঝালো দেশি পেঁয়াজ।',
    stock: 150
  },
  {
    id: '3_4',
    name: 'কাঁচা মরিচ (২৫০ গ্রাম)',
    price: 40,
    unit: 'প্যাকেট',
    category: Category.VEGETABLES,
    image: 'https://images.unsplash.com/photo-1588252303782-cb80119cb665?auto=format&fit=crop&q=80&w=400',
    description: 'তাজা ও ঝাল কাঁচা মরিচ।',
    stock: 100
  },
  {
    id: '3_5',
    name: 'তাজা দেশি রসুন (১ কেজি)',
    price: 160,
    unit: 'কেজি',
    category: Category.VEGETABLES,
    image: 'https://images.unsplash.com/photo-1540148426945-6cf22a6b2383?auto=format&fit=crop&q=80&w=400',
    description: 'রান্নায় সুগন্ধ ও পুষ্টির জন্য দেশি রসুন।',
    stock: 90
  },

  // --- ফল (FRUITS) ---
  {
    id: '4',
    name: 'সবরি কলা (১ ডজন)',
    price: 120,
    unit: 'ডজন',
    category: Category.FRUITS,
    image: 'https://images.unsplash.com/photo-1528825871115-3581a5387919?auto=format&fit=crop&q=80&w=400',
    description: 'মিষ্টি ও সুস্বাদু সবরি কলা।',
    stock: 30
  },
  {
    id: '4_2',
    name: 'মিষ্টি মাল্টা (১ কেজি)',
    price: 220,
    unit: 'কেজি',
    category: Category.FRUITS,
    image: 'https://images.unsplash.com/photo-1611080626919-7cf5a9dbab5b?auto=format&fit=crop&q=80&w=400',
    description: 'রসালো ও ভিটামিন সি সমৃদ্ধ আমদানিকৃত মিষ্টি মাল্টা।',
    stock: 50
  },
  {
    id: '4_3',
    name: 'ফুজি আপেল (১ কেজি)',
    price: 280,
    unit: 'কেজি',
    category: Category.FRUITS,
    image: 'https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?auto=format&fit=crop&q=80&w=400',
    description: 'মচমচে এবং সুস্বাদু লাল ফুজি আপেল।',
    stock: 40
  },
  {
    id: '4_4',
    name: 'তাজা ড্রাগন ফল (১ কেজি)',
    price: 320,
    unit: 'কেজি',
    category: Category.FRUITS,
    image: 'https://images.unsplash.com/photo-1501196354995-cbb51c65aaea?auto=format&fit=crop&q=80&w=400',
    description: 'পুষ্টিগুণে ভরপুর চমৎকার গোলাপী ড্রাগন ফল।',
    stock: 25
  },
  {
    id: '4_5',
    name: 'পাকা পেঁপে (১ পিস)',
    price: 90,
    unit: 'পিস',
    category: Category.FRUITS,
    image: 'https://images.unsplash.com/photo-1517282009859-f000ec3b26fe?auto=format&fit=crop&q=80&w=400',
    description: 'মিষ্টি ও হজমে সাহায্যকারী পাকা পেঁপে।',
    stock: 35
  },

  // --- নাস্তা (SNACKS) ---
  {
    id: '5',
    name: 'প্রাণ চানাচুর (১৫০ গ্রাম)',
    price: 45,
    unit: 'প্যাকেট',
    category: Category.SNACKS,
    image: 'https://images.unsplash.com/photo-1601050690597-df056fb46b45?auto=format&fit=crop&q=80&w=400',
    description: 'মচমচে এবং ঝাল চানাচুর।',
    stock: 100
  },
  {
    id: '5_2',
    name: 'বনফুল টোস্ট বিস্কুট (৩৫০ গ্রাম)',
    price: 75,
    unit: 'প্যাকেট',
    category: Category.SNACKS,
    image: 'https://images.unsplash.com/photo-1558961312-50a49c95419e?auto=format&fit=crop&q=80&w=400',
    description: 'চা দিয়ে খাওয়ার জন্য অত্যন্ত মচমচে টোস্ট বিস্কুট।',
    stock: 60
  },
  {
    id: '5_3',
    name: 'কোকোলা নুডলস (৮ প্যাক)',
    price: 110,
    unit: 'প্যাকেট',
    category: Category.SNACKS,
    image: 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&q=80&w=400',
    description: 'বাচ্চাদের পছন্দের ঝটপট মজাদার কোকোলা এগ নুডলস।',
    stock: 80
  },
  {
    id: '5_4',
    name: 'ডানো ইনস্ট্যান্ট গুঁড়ো দুধ (৫০০ গ্রাম)',
    price: 440,
    unit: 'প্যাকেট',
    category: Category.SNACKS,
    image: 'https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&q=80&w=400',
    description: 'চা, মিষ্টি ও সাধারণ পানের জন্য পুষ্টিকর ফুল ক্রিম গুঁড়ো দুধ।',
    stock: 45
  },
  {
    id: '5_5',
    name: 'ইস্পাহানি মির্জাপুর চা পাতা (৪০০ গ্রাম)',
    price: 165,
    unit: 'প্যাকেট',
    category: Category.SNACKS,
    image: 'https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&q=80&w=400',
    description: 'সতেজ ও সুগন্ধি কড়া লিকারের সেরা ব্লেন্ড চা পাতা।',
    stock: 90
  },

  // --- পানীয় (BEVERAGES) ---
  {
    id: '6',
    name: 'কোকা-কোলা (৫০০ মিলি)',
    price: 40,
    unit: 'বোতল',
    category: Category.BEVERAGES,
    image: 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?auto=format&fit=crop&q=80&w=400',
    description: 'ঠান্ডা রিফ্রেশিং পানীয়।',
    stock: 80
  },
  {
    id: '6_2',
    name: 'স্প্রাইট (৫০০ মিলি)',
    price: 40,
    unit: 'বোতল',
    category: Category.BEVERAGES,
    image: 'https://images.unsplash.com/photo-1625772291427-f3f7ca4ab321?auto=format&fit=crop&q=80&w=400',
    description: 'লেমন স্বাদের দুর্দান্ত রিফ্রেশিং ও গ্যাসীয় পানীয়।',
    stock: 75
  },
  {
    id: '6_3',
    name: 'প্রাণ ফ্রুটো ম্যাঙ্গো জুস (১ লিটার)',
    price: 95,
    unit: 'বোতল',
    category: Category.BEVERAGES,
    image: 'https://images.unsplash.com/photo-1546173159-315724a31696?auto=format&fit=crop&q=80&w=400',
    description: 'পাকা আমের সুস্বাদু ও রিফ্রেশিং ফলের জুস।',
    stock: 50
  },
  {
    id: '6_4',
    name: 'নেসকেফে ক্লাসিক কফি (৫০ গ্রাম)',
    price: 220,
    unit: 'জার',
    category: Category.BEVERAGES,
    image: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&q=80&w=400',
    description: 'সকালকে চাঙ্গা করতে চমৎকার সুগন্ধি ইনস্ট্যান্ট ব্ল্যাক কফি।',
    stock: 40
  },
  {
    id: '6_5',
    name: 'মাম মিনারেল ওয়াটার (২ লিটার)',
    price: 30,
    unit: 'বোতল',
    category: Category.BEVERAGES,
    image: 'https://images.unsplash.com/photo-1608885898957-a599fb15ec35?auto=format&fit=crop&q=80&w=400',
    description: 'শতভাগ বিশুদ্ধ ও নিরাপদ মিনারেল ওয়াটার।',
    stock: 150
  },

  // --- গৃহস্থালি (HOUSEHOLD) ---
  {
    id: '7_1',
    name: 'হুইল ডিটারজেন্ট পাউডার (৫০০ গ্রাম)',
    price: 60,
    unit: 'প্যাকেট',
    category: Category.HOUSEHOLD,
    image: 'https://images.unsplash.com/photo-1563453392212-326f5e854473?auto=format&fit=crop&q=80&w=400',
    description: 'কাপড় সহজে পরিষ্কার এবং উজ্জ্বল করার জন্য দারুণ ডিটারজেন্ট পাউডার।',
    stock: 100
  },
  {
    id: '7_2',
    name: 'ভিম লিকুইড ডিসওয়াশ (২৫০ মিলি)',
    price: 70,
    unit: 'বোতল',
    category: Category.HOUSEHOLD,
    image: 'https://images.unsplash.com/photo-1563453392212-326f5e854473?auto=format&fit=crop&q=80&w=400',
    description: 'লেবুর সুগন্ধযুক্ত শক্তিশালী থালাবাসন পরিষ্কার করার লিকুইড।',
    stock: 85
  },
  {
    id: '7_3',
    name: 'লাইফবয় লাইফগার্ড সাবান (১০০ গ্রাম)',
    price: 50,
    unit: 'পিস',
    category: Category.HOUSEHOLD,
    image: 'https://images.unsplash.com/photo-1607006342411-1a90e5d160df?auto=format&fit=crop&q=80&w=400',
    description: 'জীবাণুমুক্ত ও সুরক্ষিত ত্বকের জন্য অ্যান্টিব্যাকটেরিয়াল সাবান।',
    stock: 120
  },
  {
    id: '7_4',
    name: 'হারপিক টয়লেট ক্লিনার (৭৫০ মিলি)',
    price: 175,
    unit: 'বোতল',
    category: Category.HOUSEHOLD,
    image: 'https://images.unsplash.com/photo-1563453392212-326f5e854473?auto=format&fit=crop&q=80&w=400',
    description: 'টয়লেটের দীর্ঘস্থায়ী পরিচ্ছন্নতা ও শতভাগ রোগজীবাণু ধ্বংসকারী।',
    stock: 60
  },
  {
    id: '7_5',
    name: 'পেপসোডেন্ট টুথপেস্ট (২০০ গ্রাম)',
    price: 155,
    unit: 'প্যাকেট',
    category: Category.HOUSEHOLD,
    image: 'https://images.unsplash.com/photo-1559599101-f09722fb4948?auto=format&fit=crop&q=80&w=400',
    description: 'দাঁত মজবুত ও নিশ্বাস সতেজ রাখার জন্য সেরা টুথপেস্ট।',
    stock: 70
  }
];

export const INITIAL_SLIDES: Slide[] = [
  {
    id: 's1',
    image: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&q=80&w=1200',
    title: 'টাটকা ও সতেজ বাজার একদম ঘরের দরজায়!',
    subtitle: 'বদলগাছীর সবচেয়ে বিশ্বস্ত অনলাইন গ্রোসরি শপ। ১ ঘণ্টার মধ্যে ডেলিভারি নিশ্চিত।',
    buttonText: 'বাজার শুরু করুন'
  },
  {
    id: 's2',
    image: 'https://images.unsplash.com/photo-1543083477-4f77cdaae6d2?auto=format&fit=crop&q=80&w=1200',
    title: 'সাপ্তাহিক ধামাকা অফার!',
    subtitle: 'চাল, ডাল এবং তেলের ওপর পান বিশেষ মূল্যছাড়। অফার সীমিত সময়ের জন্য।',
    buttonText: 'অফার দেখুন'
  },
  {
    id: 's3',
    image: 'https://images.unsplash.com/photo-1488459716781-31db52582fe9?auto=format&fit=crop&q=80&w=1200',
    title: 'সুস্থ থাকুন, নিরাপদ পণ্য কিনুন',
    subtitle: 'আমরা দিচ্ছি ১০০% ভেজালমুক্ত পণ্যের নিশ্চয়তা। আপনার পরিবারের স্বাস্থ্য আমাদের অগ্রাধিকার।',
    buttonText: 'আমাদের সম্পর্কে'
  }
];

export const INITIAL_COUPONS = [
  {
    id: 'c1',
    code: 'SAMSUL50',
    discountType: 'FIXED' as const,
    discountValue: 50,
    minOrderAmount: 500,
    isActive: true
  },
  {
    id: 'c2',
    code: 'WELCOME10',
    discountType: 'PERCENTAGE' as const,
    discountValue: 10,
    minOrderAmount: 300,
    isActive: true
  }
];

export const INITIAL_REVIEWS = [
  {
    id: 'r1',
    customerName: 'মোঃ রফিকুল ইসলাম',
    location: 'বদলগাছী সদর, নওগাঁ',
    rating: 5,
    comment: 'অর্ডার দেওয়ার ৪৫ মিনিটের মধ্যে একদম তাজা শাক-সবজি ও চাল পেয়েছি। সামসুল ভাইয়ের সার্ভিসে আমি খুবই সন্তুষ্ট!',
    date: '২০২৪-০৭-২০',
    isApproved: true
  },
  {
    id: 'r2',
    customerName: 'মোছাঃ নাসরিন সুলতানা',
    location: 'উপরিগ্রাম, বদলগাছী',
    rating: 5,
    comment: 'অনলাইনে এত সুন্দর ও নিখুঁত গ্রোসরি সার্ভিস নওগাঁয় সত্যিই অসাধারণ। খাঁটি সরিষার তেল ও চিনিগুঁড়া চাল দারুণ ছিল।',
    date: '২০২৪-০৭-২২',
    isApproved: true
  },
  {
    id: 'r3',
    customerName: 'কামরুল হাসান',
    location: 'হাটশোভা, বদলগাছী',
    rating: 5,
    comment: 'বাজারের চেয়ে দামে কম এবং বাসায় বসে নগদ টাকায় ক্যাশ অন ডেলিভারি দেওয়া যায়। কোনো ভেজাল নেই।',
    date: '২০২৪-০৭-২৪',
    isApproved: true
  }
];

export const INITIAL_STORE_CONFIG = {
  storeName: "সামসুল'স গ্রোসরি",
  phone: '০১৭০০-০০০০০০',
  whatsapp: '01700000000',
  address: 'বদলগাছী সদর বাজার, নওগাঁ',
  deliveryFee: 30,
  freeDeliveryMin: 1000,
  announcementText: '⚡ ১০০০ টাকার উপরে কেনাকাটায় ফ্রি হোম ডেলিভারি! বদলগাছী সদরে ১ ঘণ্টার দ্রুততম সার্ভিস।',
  isAnnouncementActive: true
};

