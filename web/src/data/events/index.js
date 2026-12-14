import { NEWS } from './news.js';
import { PERSON } from './person.js';
import { FAMILY } from './family.js';
import { REGION } from './region.js';
import { ROUTE } from './route.js';
import { GENERIC } from './generic.js';
import { RANK } from './rank.js';

export const EVENTS = [...NEWS, ...PERSON, ...FAMILY, ...REGION, ...ROUTE, ...GENERIC, ...RANK];
