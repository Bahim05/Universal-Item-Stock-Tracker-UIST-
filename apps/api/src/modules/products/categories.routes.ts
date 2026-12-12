import { categoryInputSchema } from '@uist/shared';
import { Hono } from 'hono';
import type { Db } from '../../db/client';
import { parseIdParam, parseJson } from '../../lib/validate';
import type { AppEnv } from '../../middleware/auth';
import * as service from './categories.service';

export function categoriesRoutes(db: Db) {
  return new Hono<AppEnv>()
    .get('/', async (c) => c.json(await service.listCategories(db, c.get('userId'))))
    .post('/', async (c) => {
      const input = await parseJson(c, categoryInputSchema);
      return c.json(await service.createCategory(db, c.get('userId'), input), 201);
    })
    .patch('/:id', async (c) => {
      const input = await parseJson(c, categoryInputSchema);
      return c.json(await service.updateCategory(db, c.get('userId'), parseIdParam(c), input));
    })
    .delete('/:id', async (c) => {
      await service.deleteCategory(db, c.get('userId'), parseIdParam(c));
      return c.body(null, 204);
    });
}
