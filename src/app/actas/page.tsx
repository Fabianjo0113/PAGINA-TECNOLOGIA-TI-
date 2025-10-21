
"use client";

import { redirect } from 'next/navigation';

// This page now simply redirects to the main history page.
export default function ActasRedirectPage() {
  redirect('/actas/historial');
}
