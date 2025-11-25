"use client";

import { EventEmitter } from 'events';

// This is a client-side module, so we can use EventEmitter.
// We use this to broadcast Firestore permission errors to a listener component.
export const errorEmitter = new EventEmitter();
