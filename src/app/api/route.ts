
import { NextResponse } from 'next/server';

export async function GET() {
  try {
    // In a real scenario, you would establish a connection to your database here.
    // For this example, we'll just simulate a successful connection.
    const dbConnectionStatus = "Successfully connected to the database.";
    
    return NextResponse.json({ message: "API is running", database: dbConnectionStatus });
  } catch (error) {
    console.error("Database connection error:", error);
    return NextResponse.json({ error: 'Failed to connect to the database' }, { status: 500 });
  }
}
