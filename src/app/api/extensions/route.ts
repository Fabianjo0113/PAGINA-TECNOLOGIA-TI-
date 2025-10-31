
import { NextResponse } from 'next/server';
import { db } from '@/lib/firebase';
import { collection, getDocs, orderBy, query } from 'firebase/firestore';
import type { UserProfileData } from '@/lib/schema';
import type { Extension } from '@/lib/data';
import { Timestamp } from 'firebase/firestore';

// This function directly fetches user data from Firestore for the API route.
// It avoids calling server actions from an API route, which was causing circular dependency issues.
async function getUsersFromDb(): Promise<UserProfileData[]> {
    try {
        const usersCollection = collection(db, 'users');
        const q = query(usersCollection, orderBy('createdAt', 'desc'));
        const querySnapshot = await getDocs(q);
        return querySnapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                ...data,
                createdAt: (data.createdAt as Timestamp)?.toDate(),
            } as UserProfileData;
        });
    } catch (error) {
        console.error("Error fetching users from DB for API: ", error);
        return [];
    }
}


export async function GET() {
  try {
    const users = await getUsersFromDb();
    
    const extensions: Extension[] = users.map((user, index) => ({
      id: user.id ? parseInt(user.id.replace(/\D/g, '').slice(0, 9), 10) : index, // Simple numeric ID from user id
      name: user.displayName || user.email || 'Usuario Desconocido',
      department: user.cargo || 'No especificado',
      extension: user.phoneNumber || 'N/A', // Assuming extension is stored in phoneNumber for now
      celular: user.phoneNumber || 'N/A',
      location: user.location || 'No especificado',
      address: user.location || 'No especificado',
      regional: user.regional as Extension['regional'] || 'No especificado',
      imageUrl: user.photoURL || `https://i.ibb.co/LQrM2Th/image.png`,
    }));

    return NextResponse.json(extensions);
  } catch (error) {
    console.error("Error fetching users for extensions API:", error);
    return NextResponse.json({ error: 'Failed to fetch user data' }, { status: 500 });
  }
}
