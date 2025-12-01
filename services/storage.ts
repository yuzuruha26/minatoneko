
import { Cat, FeedingPoint, Zone, Member } from '../types';
import { FEEDING_POINTS, ZONES, MOCK_MEMBERS } from '../constants';
import { db, storage as firebaseStorage, isConfigured, waitForAuth } from './firebase';
import { 
  collection, 
  getDocs, 
  doc, 
  setDoc, 
  writeBatch, 
  Firestore 
} from "firebase/firestore";
import { 
  ref, 
  uploadString, 
  getDownloadURL, 
  FirebaseStorage 
} from "firebase/storage";

class DataService {
  public useCloud: boolean;

  constructor() {
    this.useCloud = isConfigured;
    if (this.useCloud) {
      console.log("Storage Service: Using Firebase Cloud Firestore & Storage (Modular)");
      // Try to seed automatically on startup
      this.seedDatabase();
    } else {
      console.log("Storage Service: Using Mock Data (In-Memory)");
    }
  }

  // --- SEEDING LOGIC ---
  public async seedDatabase(force: boolean = false) {
    if (!this.useCloud) return;

    try {
      // Wait for auth to be ready before trying to read/write
      await waitForAuth();

      const catsRef = collection(db as Firestore, 'cats');
      const catsSnapshot = await getDocs(catsRef);

      if (catsSnapshot.empty || force) {
        console.log("Seeding random data... (Force:", force, ")");
        const batch = writeBatch(db as Firestore);

        // Seed Zones
        for (const zone of ZONES) {
          const ref = doc(db as Firestore, 'zones', zone.id);
          batch.set(ref, zone);
        }

        // Seed Points
        for (const point of FEEDING_POINTS) {
          const ref = doc(db as Firestore, 'points', point.id);
          batch.set(ref, point);
        }

        // --- Generate Random Cats ---
        const generatedCats = this.generateRandomCats();
        for (const cat of generatedCats) {
          const ref = doc(db as Firestore, 'cats', cat.id);
          batch.set(ref, cat);
        }

        // Seed Members
        for (const member of MOCK_MEMBERS) {
           const ref = doc(db as Firestore, 'members', member.id);
           batch.set(ref, member);
        }

        await batch.commit();
        console.log(`Seeding complete! Inserted ${generatedCats.length} cats.`);
        if (force) {
          alert(`デモデータの生成が完了しました！\n約${generatedCats.length}匹のネコデータをランダムに作成しました。`);
        }
      }
    } catch (e: any) {
      console.error("Error during seeding:", e);
      if (force) {
        alert("エラーが発生しました: " + e.message + "\nFirebaseコンソールでAuthentication(匿名)が有効か確認してください。");
      }
    }
  }

  // Helper to generate realistic random cat data
  private generateRandomCats(): Cat[] {
    const cats: Cat[] = [];
    const names = ['ミケ', 'クロ', 'シロ', 'タマ', 'トラ', 'チビ', 'レオ', 'ルナ', 'ソラ', 'フク', 'モモ', 'カイ', 'ハナ', 'コテツ', 'マル', 'ヤマト', 'サクラ', 'アズキ', 'ムギ'];
    const suffixes = ['', 'ちゃん', 'くん', '号', '吉', '子'];
    const patterns = ['キジトラ', '黒猫', '白猫', '三毛', '茶トラ', 'ハチワレ', 'サビ', 'グレー', 'ブチ'];
    const featuresList = ['耳カットあり', '耳カットなし', '尻尾が短い', '長毛', '目が緑色', '目が金色', '首輪痕あり', '人懐っこい', '警戒心強い', '小柄', '大柄'];

    let count = 1;
    
    FEEDING_POINTS.forEach(point => {
      // 1スポットあたり 3〜7匹生成
      const numCats = Math.floor(Math.random() * 5) + 3; 
      
      for (let i = 0; i < numCats; i++) {
        const baseName = names[Math.floor(Math.random() * names.length)];
        const suffix = suffixes[Math.floor(Math.random() * suffixes.length)];
        const pattern = patterns[Math.floor(Math.random() * patterns.length)];
        const feature = featuresList[Math.floor(Math.random() * featuresList.length)];
        
        // Random Status weighted towards healthy
        const rand = Math.random();
        let status: 'healthy' | 'injured' | 'sick' | 'unknown' = 'healthy';
        if (rand > 0.95) status = 'injured';
        else if (rand > 0.9) status = 'sick';
        else if (rand > 0.85) status = 'unknown';

        // Random Last Fed (within last 3 days)
        const daysAgo = Math.random() * 3;
        const lastFedDate = new Date();
        lastFedDate.setDate(lastFedDate.getDate() - daysAgo);

        // Unique ID
        const id = `cat-${Date.now()}-${count}`;

        cats.push({
          id: id,
          name: `${baseName}${suffix}`,
          features: `${pattern}。${feature}。`,
          imageUrl: `https://picsum.photos/seed/${id}/400/400`, // Random seed image
          zoneId: point.zoneId,
          pointId: point.id,
          status: status,
          lastFed: lastFedDate.toISOString()
        });
        count++;
      }
    });

    return cats;
  }

  // --- HELPER: Image Upload ---
  private async uploadImage(path: string, dataUrl: string): Promise<string> {
    if (!this.useCloud) return dataUrl; // Return as-is if using mock

    try {
      await waitForAuth();
      // Create a storage reference
      const storageRef = ref(firebaseStorage as FirebaseStorage, path);
      
      // Upload the Base64 string (data_url format automatically handles content type)
      await uploadString(storageRef, dataUrl, 'data_url');
      
      // Get the download URL
      const downloadURL = await getDownloadURL(storageRef);
      return downloadURL;
    } catch (e) {
      console.error("Upload failed:", e);
      // Fallback: return the base64 string so we don't lose the image in the UI
      return dataUrl;
    }
  }

  // --- GENERIC HELPERS ---
  
  // Generic fetch
  private async fetchCollection<T>(collectionName: string): Promise<T[]> {
    if (!this.useCloud) {
      // Fallback to mock data based on collection name (not used when cloud is active)
      return [];
    }

    try {
      await waitForAuth();
      const colRef = collection(db as Firestore, collectionName);
      const snapshot = await getDocs(colRef);
      return snapshot.docs.map(doc => doc.data() as T);
    } catch (e) {
      console.error(`Error fetching ${collectionName}:`, e);
      return [];
    }
  }

  // Generic save
  private async saveDocument<T extends { id: string }>(collectionName: string, data: T): Promise<void> {
    if (!this.useCloud) {
      console.log(`[Mock] Saved to ${collectionName}:`, data);
      return;
    }

    try {
      await waitForAuth();
      const docRef = doc(db as Firestore, collectionName, data.id);
      await setDoc(docRef, data);
      console.log(`[Cloud] Saved to ${collectionName}:`, data.id);
    } catch (e) {
      console.error(`Error saving to ${collectionName}:`, e);
      throw e;
    }
  }

  // --- SPECIFIC METHODS ---

  // CATS
  async getCats(): Promise<Cat[]> {
    return this.fetchCollection<Cat>('cats');
  }

  async saveCat(cat: Cat, isNew: boolean): Promise<void> {
    // Intercept Image Upload
    // Check if it's a new Base64 image (starts with 'data:')
    if (this.useCloud && cat.imageUrl && cat.imageUrl.startsWith('data:')) {
      console.log("Uploading cat image to Storage...");
      const fileName = `cats/${cat.id}/profile_${Date.now()}.jpg`;
      const url = await this.uploadImage(fileName, cat.imageUrl);
      cat.imageUrl = url;
    }

    return this.saveDocument('cats', cat);
  }

  // ZONES
  async getZones(): Promise<Zone[]> {
    return this.fetchCollection<Zone>('zones');
  }

  async saveZone(zone: Zone, isNew: boolean): Promise<void> {
    return this.saveDocument('zones', zone);
  }

  // POINTS
  async getPoints(): Promise<FeedingPoint[]> {
    return this.fetchCollection<FeedingPoint>('points');
  }

  async savePoint(point: FeedingPoint, isNew: boolean): Promise<void> {
    return this.saveDocument('points', point);
  }

  // MEMBERS
  async getMembers(): Promise<Member[]> {
    return this.fetchCollection<Member>('members');
  }
}

export const storage = new DataService();
