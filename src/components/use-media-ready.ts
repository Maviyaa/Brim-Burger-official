'use client';

import { useSyncExternalStore } from 'react';

const subscribe = () => () => {};
const client = () => true;
const server = () => false;

// Some browsers modify empty video tags before hydration, even forcing a
// zero width. Render the stable photo first and mount the player on the client.
export function useMediaReady() {
  return useSyncExternalStore(subscribe, client, server);
}
