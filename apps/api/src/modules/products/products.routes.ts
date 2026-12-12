import { productCreateSchema, productListQuerySchema, productUpdateSchema } from '@uist/shared';
import { Hono } from 'hono';
import type { Db } from '../../db/client';
import { parseIdParam, parseJson, parseQuery } from '../../lib/validate';
import type { AppEnv } from '../../middleware/auth';
import * as service from './products.service';

export function productsRoutes(db: Db) {
  return new Hono<AppEnv>()
    .get('/', async (c) => {
      const query = parseQuery(c, productListQuerySchema);
      return c.json(await service.listProducts(db, c.get('userId'), query));
    })
    .get('/:id', async (c) =>
      c.json(await service.getProduct(db, c.get('userId'), parseIdParam(c))),
    )
    .post('/', async (c) => {
      const input = await parseJson(c, productCreateSchema);
      return c.json(await service.createProduct(db, c.get('userId'), input), 201);
    })
    .patch('/:id', async (c) => {
      const input = await parseJson(c, productUpdateSchema);
      return c.json(await service.updateProduct(db, c.get('userId'), parseIdParam(c), input));
    })
    .delete('/:id', async (c) => {
      await service.deleteProduct(db, c.get('userId'), parseIdParam(c));
      return c.body(null, 204);
    });
}
