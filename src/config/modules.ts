import { l, type Text } from '../i18n/lang';

/**
 * What the shop adds next. These are announcements only: no logic sits behind them.
 * When one is built, give it its own folder in src/features/, a route in src/App.tsx, and set `href` here.
 */
export type Module = { id: string; art: 'fit' | 'catalogue' | 'studio' | 'repair' | 'pass' | 'chat' | 'wallet'; name: Text; about: Text; href?: string };

export const modules: Module[] = [
  { id: 'fit', art: 'fit', name: l('Find My Fit', 'फ़ाइंड माय फ़िट', 'Find My Fit'),
    about: l('Pick your phone and see only the covers, guards and chargers that fit it.', 'अपना फ़ोन चुनें और सिर्फ़ उसी के कवर, गार्ड और चार्जर देखें।', 'Apna phone chuno aur sirf uske covers, guards aur chargers dekho.') },
  { id: 'studio', art: 'studio', name: l('Customization Studio', 'कस्टमाइज़ेशन स्टूडियो', 'Customization Studio'),
    about: l('Try a design on your phone model before it is made.', 'बनवाने से पहले अपने फ़ोन पर डिज़ाइन देखें।', 'Banwane se pehle apne phone par design dekho.') },
  { id: 'catalogue', art: 'catalogue', name: l('Phones and accessories', 'फ़ोन और एक्सेसरीज़', 'Phones aur accessories'),
    about: l('Browse the shop from home.', 'घर बैठे दुकान देखें।', 'Ghar se shop browse karo.') },
  { id: 'repair', art: 'repair', name: l('Repair tracking', 'रिपेयर ट्रैकिंग', 'Repair tracking'),
    about: l('Follow your repair from drop-off to pickup.', 'फ़ोन देने से लेने तक हर अपडेट देखें।', 'Drop se pickup tak repair track karo.') },
  { id: 'pass', art: 'pass', name: l('Digital Purchase Pass', 'डिजिटल परचेज़ पास', 'Digital Purchase Pass'),
    about: l('Your purchase details, kept on your phone.', 'ख़रीदारी की जानकारी, आपके फ़ोन में।', 'Purchase ki details, aapke phone mein.') },
  { id: 'whatsapp', art: 'chat', name: l('WhatsApp enquiries', 'WhatsApp पर पूछताछ', 'WhatsApp enquiries'),
    about: l('Ask the shop and get updates, if you choose to.', 'दुकान से पूछें और चाहें तो अपडेट पाएँ।', 'Shop se poocho aur chaho toh updates lo.') },
  { id: 'loyalty', art: 'wallet', name: l('Loyalty wallet', 'लॉयल्टी वॉलेट', 'Loyalty wallet'),
    about: l('Points on purchases, in one place.', 'ख़रीदारी के पॉइंट्स, एक ही जगह।', 'Purchase ke points, ek jagah.') },
];
