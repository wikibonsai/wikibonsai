// tend's content collections: the help docs, one subdir per tool (app/, cli/),
// plus main's lore docs so wikirefs to them link across to main.
//
//   WB_CONTENT_DIR   base dir for all collections   (default '../../_content')
//   WB_HELP_DIR      help source dir override        (default <base>/help, *.md)
//   WB_LORE_DIR      main's lore dir override        (default <base>/lore, *.md)

import path from 'path';
import type { CollectionConfig } from '$ui/content/types';
import { CONTENT_DIR } from '$ui/content/dir';
import { ROUTE_HELP, ROUTE_LORE, URL_MAIN } from '$ui/data/sites';

export const collections: CollectionConfig[] = [
  {
    name: 'help', kind: 'doc', route: ROUTE_HELP, label: 'Help',
    dir: process.env.WB_HELP_DIR ?? path.join(CONTENT_DIR, 'help'),
    recursive: true,
    match: /\.md$/,
    groups: [{ key: 'app', label: 'App' }, { key: 'cli', label: 'CLI' }],
  },
  {
    name: 'lore', kind: 'doc', route: ROUTE_LORE, label: 'Lore',
    dir: process.env.WB_LORE_DIR ?? path.join(CONTENT_DIR, 'lore'),
    recursive: true,
    match: /\.md$/,
    origin: URL_MAIN,
  },
];
