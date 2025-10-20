
'use server';

import { db } from '@/lib/firebase';
import { UserCourseProgressSchema, type UserCourseProgressData } from '@/lib/schema';
import { collection, doc, arrayUnion, getDoc, setDoc } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';

/**
 * Marks a specific lesson as completed for a user.
 * @param {string} userId - The ID of the user.
 * @param {string} lessonId - The ID of the lesson to mark as completed.
 * @returns {Promise<{ success: boolean; error?: string }>} An object indicating success or failure.
 */
export async function markLessonAsCompleted(userId: string, lessonId: string): Promise<{ success: boolean; error?: string }> {
    if (!userId || !lessonId) {
        return { success: false, error: "User ID and Lesson ID are required." };
    }
    const userProgressRef = doc(db, 'courseProgress', userId);
    try {
        await setDoc(userProgressRef, {
            completedLessons: arrayUnion(lessonId)
        }, { merge: true });
        revalidatePath('/curso-induccion');
        revalidatePath(`/curso-induccion/${lessonId}`);
        return { success: true };
    } catch (error: any) {
        console.error("Error marking lesson as completed:", error);
        return { success: false, error: error.message };
    }
}

/**
 * Retrieves the course progress for a specific user.
 * @param {string} userId - The ID of the user.
 * @returns {Promise<string[]>} A promise that resolves to an array of completed lesson IDs.
 */
export async function getUserCourseProgress(userId: string): Promise<string[]> {
    if (!userId) return [];
    try {
        const userProgressRef = doc(db, 'courseProgress', userId);
        const docSnap = await getDoc(userProgressRef);
        if (docSnap.exists()) {
            const data = docSnap.data() as UserCourseProgressData;
            return data.completedLessons || [];
        }
        return [];
    } catch (error) {
        console.error("Error fetching user course progress:", error);
        return [];
    }
}
