// trimmed copy of memory-den src/den/adapter.ts: the GardenNode type the mindmap reads

export interface GardenNode {
  ref: string;
  children: GardenNode[];
  /** resource refs this concept TAGS (index rows that grow no node) */
  tags?: string[];
  /** the concept's FILE (concepts are always files) — clicking opens it */
  path?: string;
}
