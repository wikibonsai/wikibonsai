import type { Writable } from 'svelte/store';
import { writable } from 'svelte/store';

// which tree popover is open; opening either closes the other
export type TreePopover = 'concept' | 'preview' | null;

export const openPopover: Writable<TreePopover> = writable(null);
