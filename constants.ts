
import { Zone, FeedingPoint, Cat, Member } from './types';

export const ZONES: Zone[] = [
  { id: 'zone1', name: '第1区画', description: '丘陵・工場エリア' },
  { id: 'zone2', name: '第2区画', description: '港湾・倉庫エリア' },
];

export const FEEDING_POINTS: FeedingPoint[] = [
  // Zone 1
  { id: 'z1-hill', name: '第2の丘', zoneId: 'zone1' },
  { id: 'z1-glass', name: 'ガラス工場', zoneId: 'zone1' },
  { id: 'z1-deadend', name: 'どんつき', zoneId: 'zone1' },
  { id: 'z1-lumber', name: '木材置き場', zoneId: 'zone1' },
  { id: 'z1-nittsu', name: '日通', zoneId: 'zone1' },
  { id: 'z1-fence', name: '高フェンス', zoneId: 'zone1' },
  // Zone 2
  { id: 'z2-tezuka', name: 'テヅカ', zoneId: 'zone2' },
  { id: 'z2-yakult', name: 'ヤクルト', zoneId: 'zone2' },
  { id: 'z2-yamaguchi', name: '山口水産', zoneId: 'zone2' },
  { id: 'z2-isuzu', name: 'イスズ', zoneId: 'zone2' },
  { id: 'z2-sharp', name: 'シャープ', zoneId: 'zone2' },
  { id: 'z2-makita', name: 'マキタ', zoneId: 'zone2' },
  { id: 'z2-ships', name: '船三艘', zoneId: 'zone2' },
];

// Helper to generate mock cats to reach ~57 cats
const generateCats = (): Cat[] => {
  const cats: Cat[] = [];
  const patterns = ['キジトラ', '黒猫', '三毛', '茶トラ', 'ハチワレ', '白猫', 'サビ'];
  const baseNames = ['ミケ', 'クロ', 'チビ', 'レオ', 'ルナ', 'ソラ', 'フク', 'タマ', 'モモ', 'カイ'];
  
  let count = 1;
  FEEDING_POINTS.forEach(point => {
    // Distribute approx 4-5 cats per point
    const numCats = Math.floor(Math.random() * 3) + 3; 
    for (let i = 0; i < numCats; i++) {
      const pattern = patterns[Math.floor(Math.random() * patterns.length)];
      cats.push({
        id: `cat-${count}`,
        name: `${baseNames[count % baseNames.length]} (${count}号)`,
        features: `${pattern}。耳カット${Math.random() > 0.5 ? 'あり' : 'なし'}。`,
        imageUrl: `https://picsum.photos/seed/cat${count}/400/400`,
        zoneId: point.zoneId,
        pointId: point.id,
        status: 'healthy',
        lastFed: new Date(Date.now() - Math.floor(Math.random() * 86400000 * 2)).toISOString()
      });
      count++;
    }
  });
  return cats;
};

export const MOCK_CATS = generateCats();

export const MOCK_MEMBERS: Member[] = [
  {
    id: 'admin-01',
    name: '管理者 (港 太郎)',
    role: 'admin',
    phoneModel: 'iPhone 15 Pro',
    availableHours: '全日 9:00 - 18:00',
    membershipExpiry: '2030-12-31',
    contactMethod: '携帯電話 (090-XXXX-XXXX)'
  },
  {
    id: 'user-01',
    name: 'ボランティア (猫田 花子)',
    role: 'general',
    phoneModel: 'Xperia 1 V',
    availableHours: '平日 18:00以降, 土日祝',
    membershipExpiry: '2025-03-31',
    contactMethod: 'LINE'
  },
  {
    id: 'user-02',
    name: '鈴木 一郎',
    role: 'general',
    phoneModel: 'AQUOS sense8',
    availableHours: '月・水・金 午前中',
    membershipExpiry: '2024-12-31', // Expired example
    contactMethod: 'メール'
  }
];
