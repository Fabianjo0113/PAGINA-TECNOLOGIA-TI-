import { NextResponse } from 'next/server';
import { getUsers } from '@/lib/actions';
import type { Extension } from '@/lib/data';

export async function GET() {
  try {
    const users = await getUsers();
    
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
