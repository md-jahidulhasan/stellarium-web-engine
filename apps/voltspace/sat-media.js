/* Shared satellite card image/caption resolver for /earth-satellites/ and /sky/.
   cut: the same photo with the background removed (transparent PNG), drawn on the 3D orbit. */

const GROUP_INDICATORS = {
  weather: { src: '/assets/sky3d/img/weather-indicator.jpg?v=a445ca8d', alt: 'আবহাওয়া স্যাটেলাইটের প্রতীকী নির্দেশক চিত্র' },
  nav: { src: '/assets/sky3d/img/nav-indicator.jpg?v=9fe8d850', alt: 'নেভিগেশন স্যাটেলাইটের প্রতীকী নির্দেশক চিত্র' },
  geo: { src: '/assets/sky3d/img/geo-indicator.jpg?v=a884ff77', alt: 'ভূ-স্থির যোগাযোগ স্যাটেলাইটের প্রতীকী নির্দেশক চিত্র' },
  resource: { src: '/assets/sky3d/img/resource-indicator.jpg?v=6826fc02', alt: 'পৃথিবী পর্যবেক্ষণ স্যাটেলাইটের প্রতীকী নির্দেশক চিত্র' },
  science: { src: '/assets/sky3d/img/science-indicator.jpg?v=f720594a', alt: 'বিজ্ঞান ও মহাকাশ গবেষণা স্যাটেলাইটের প্রতীকী নির্দেশক চিত্র' },
};

export function satMedia(s, getName, getGroupLabel) {
  const nm = (s.name || '').toUpperCase();
  const title = getName(s);
  if (s.id === 25544) return { src: '/assets/sky3d/img/iss.webp?v=b9d7b76c', cut: '/assets/sky3d/img/cut/iss.webp?v=45b3178d', alt: 'মহাকাশে আন্তর্জাতিক মহাকাশ স্টেশন', cap: 'ছবি: NASA (iss056e201248, ২০১৮)' };
  if (s.id === 43463) return { src: '/assets/sky3d/img/bd1.jpg?v=ce9a98d4', alt: 'বাংলাদেশ স্যাটেলাইট-১ উৎক্ষেপণ', cap: 'ছবি: SpaceX (CC0, ১১ মে ২০১৮)' };
  if (s.id === 20580) return { src: '/assets/sky3d/img/hst.jpg?v=34261b46', cut: '/assets/sky3d/img/cut/hst.webp?v=7d8c762f', alt: 'পৃথিবীর কক্ষপথে হাবল স্পেস টেলিস্কোপ', cap: 'ছবি: NASA (STS-125)' };
  if (s.id === 48274) return { src: '/assets/sky3d/img/css.jpg?v=24ffb056', cut: '/assets/sky3d/img/cut/css.webp?v=d155a175', alt: 'তিয়ানগং মহাকাশ স্টেশন', cap: 'চিত্র: Shujianyang / Wikimedia (CC BY-SA 4.0)' };
  if (nm.includes('NOAA') || nm.includes('SUOMI') || nm.includes('JPSS')) return { src: '/assets/sky3d/img/noaa.jpg?v=9589d141', cut: '/assets/sky3d/img/cut/noaa.webp?v=26cbf7dc', alt: `${title} আবহাওয়া স্যাটেলাইট`, cap: 'চিত্র: NASA / NOAA (JPSS)' };
  if (nm.includes('GOES') || nm.includes('EWS-G')) return { src: '/assets/sky3d/img/goes.jpg?v=7d0736e4', cut: '/assets/sky3d/img/cut/goes.webp?v=628fcd21', alt: `${title} আবহাওয়া স্যাটেলাইট`, cap: 'চিত্র: NASA / NOAA (GOES-R)' };
  if (nm.includes('LANDSAT')) return { src: '/assets/sky3d/img/landsat.jpg?v=8c78c890', cut: '/assets/sky3d/img/cut/landsat.webp?v=6acb4257', alt: `${title} পর্যবেক্ষণ স্যাটেলাইট`, cap: 'ছবি: NASA (Landsat)' };
  if (nm.includes('SENTINEL')) return { src: '/assets/sky3d/img/sentinel.jpg?v=b3d88832', cut: '/assets/sky3d/img/cut/sentinel.webp?v=522da5c5', alt: `${title} কোপারনিকাস স্যাটেলাইট`, cap: 'ছবি: Rama / Wikimedia (CC BY-SA 2.0 fr)' };
  if (nm === 'AQUA' || nm === 'TERRA' || nm === 'AURA' || nm.startsWith('AQUA ') || nm.startsWith('TERRA ') || nm.startsWith('AURA ')) {
    return { src: '/assets/sky3d/img/aqua.jpg?v=ef130535', cut: '/assets/sky3d/img/cut/aqua.webp?v=5654e306', alt: `${title} পৃথিবী পর্যবেক্ষণ যান`, cap: 'চিত্র: NASA Earth Science' };
  }
  if (nm.includes('GPS ')) return { src: '/assets/sky3d/img/gps.jpg?v=1deff78d', cut: '/assets/sky3d/img/cut/gps.webp?v=b8fd76dc', alt: `${title} নেভিগেশন স্যাটেলাইট`, cap: 'চিত্র: U.S. Air Force (GPS Block III · Public Domain)' };
  if (nm.includes('TDRS')) return { src: '/assets/sky3d/img/tdrs.jpg?v=432e5c01', cut: '/assets/sky3d/img/cut/tdrs.webp?v=efbbd36a', alt: `${title} রিলে স্যাটেলাইট`, cap: 'ছবি: NASA (TDRS)' };
  if (s.type === 'R/B') {
    return { isIndicator: true, src: '/assets/sky3d/img/rb-indicator.jpg?v=c0170446', alt: 'রকেটের পরিত্যক্ত অংশের প্রতীকী নির্দেশক চিত্র', cap: `প্রতীকী নির্দেশক চিত্র · ${getGroupLabel(s.g)} (নিজস্ব ছবি সংরক্ষিত নেই)` };
  }
  const catImg = GROUP_INDICATORS[s.g] || { src: '/assets/sky3d/img/sat-indicator.jpg?v=bf1c3f90', alt: 'স্যাটেলাইটের প্রতীকী নির্দেশক চিত্র' };
  return { isIndicator: true, src: catImg.src, alt: catImg.alt, cap: `প্রতীকী নির্দেশক চিত্র · ${getGroupLabel(s.g)} (নিজস্ব ছবি সংরক্ষিত নেই)` };
}
