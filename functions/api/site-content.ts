interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(colName?: string): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[]; success: boolean }>;
  run(): Promise<{ success: boolean }>;
}

interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch<T = unknown>(statements: D1PreparedStatement[]): Promise<T[]>;
}

interface Env {
  DB?: D1Database;
  ADMIN_USER?: string;
  ADMIN_PASSWORD_HASH?: string;
}

interface PagesContext {
  request: Request;
  env: Env;
}

const DEFAULT_ADMIN_USER = 'admin';
// SHA-256 of "themantis-salt-v1:mantis2026"
const DEFAULT_ADMIN_HASH = 'cc94f0d71afc256d29fdc43dd5d0baaff1d349aa52ba8ae72c9057012c22a666';

function getDefaultCache(): Cache | undefined {
  try {
    return (caches as unknown as { default?: Cache })?.default;
  } catch {
    return undefined;
  }
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function isValidHashFormat(hash: string): boolean {
  return /^[a-f0-9]{64}$/i.test(hash);
}

async function verifyServerAdminAuth(request: Request, env: Env): Promise<boolean> {
  const user = (request.headers.get('X-Admin-User') || '').trim();
  const hash = (request.headers.get('X-Admin-Hash') || '').trim().toLowerCase();

  if (!user || !isValidHashFormat(hash)) {
    return false;
  }

  // Allow env-configured credentials if explicitly provided
  if (env.ADMIN_USER && env.ADMIN_PASSWORD_HASH) {
    return (
      constantTimeEqual(user, env.ADMIN_USER.trim()) &&
      constantTimeEqual(hash, env.ADMIN_PASSWORD_HASH.trim().toLowerCase())
    );
  }

  if (!env.DB) return false;

  try {
    const existing = await env.DB.prepare(
      'SELECT id, username, password_hash, role FROM admin_users WHERE username = ? LIMIT 1'
    )
      .bind(user)
      .first<{ id: string; username: string; password_hash: string; role: string }>();

    if (existing) {
      return (
        existing.role === 'admin' &&
        constantTimeEqual(hash, existing.password_hash.toLowerCase())
      );
    }

    // Check if any admin user exists in D1; if table is empty, allow default credentials & seed
    const anyAdmin = await env.DB.prepare(
      'SELECT id FROM admin_users LIMIT 1'
    ).first<{ id: string }>();

    if (!anyAdmin) {
      return (
        constantTimeEqual(user, DEFAULT_ADMIN_USER) &&
        constantTimeEqual(hash, DEFAULT_ADMIN_HASH)
      );
    }
  } catch {
    // If admin_users table has not been created yet, deny unsafe writes
    return false;
  }

  return false;
}

function jsonResponse(
  data: unknown,
  status = 200,
  cacheControl = 'no-store'
): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': cacheControl,
    },
  });
}

function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function onRequestGet({ request, env }: PagesContext): Promise<Response> {
  if (!env?.DB) {
    return jsonResponse({ ok: true, d1Bound: false, schemaReady: false, content: null });
  }

  const url = new URL(request.url);
  const bypassCache = url.searchParams.get('fresh') === '1';
  const cache = getDefaultCache();
  const cacheKey = new Request(`${url.origin}/api/site-content`, { method: 'GET' });

  if (!bypassCache && cache) {
    const cached = await cache.match(cacheKey);
    if (cached) {
      return cached;
    }
  }

  try {
    const [
      settingRes,
      categoriesRes,
      coloursRes,
      productsRes,
      aboutRes,
      helpRes,
    ] = await env.DB.batch([
      env.DB.prepare(
        'SELECT setting_key, setting_value, updated_at FROM site_settings WHERE setting_key = ? LIMIT 1'
      ).bind('brand_hero_sections'),
      env.DB.prepare(
        'SELECT id, name, image, count_label, show_on_home, sort_order FROM categories ORDER BY sort_order ASC LIMIT 100'
      ),
      env.DB.prepare(
        'SELECT id, name, hex, secondary_hex, is_core_nine, note FROM colours LIMIT 100'
      ),
      env.DB.prepare(
        'SELECT id, slug, name, gender, category, sub_category, price, is_new, is_bestseller, fabric_badge, weight_or_gauge, composition, care, mill_id, short_description, details_json, colours_json, sizes_json, default_colour, front_image, back_image, colour_images_json, created_at FROM products ORDER BY created_at DESC LIMIT 200'
      ),
      env.DB.prepare(
        'SELECT id, title, content, sort_order FROM about_sections ORDER BY sort_order ASC LIMIT 100'
      ),
      env.DB.prepare(
        'SELECT id, title, content, sort_order FROM help_sections ORDER BY sort_order ASC LIMIT 100'
      ),
    ]);

    const settingRow = (settingRes as { results: Array<{ setting_value: string; updated_at: number }> })
      .results?.[0];
    const categoriesRows =
      (categoriesRes as {
        results: Array<{
          id: string;
          name: string;
          image: string;
          count_label: string;
          show_on_home: number;
        }>;
      }).results || [];
    const coloursRows =
      (coloursRes as {
        results: Array<{
          id: string;
          name: string;
          hex: string;
          secondary_hex: string;
          is_core_nine: number;
          note: string;
        }>;
      }).results || [];
    const productsRows =
      (productsRes as {
        results: Array<{
          id: string;
          slug: string;
          name: string;
          gender: string;
          category: string;
          sub_category: string;
          price: number;
          is_new: number;
          is_bestseller: number;
          fabric_badge: string;
          weight_or_gauge: string;
          composition: string;
          care: string;
          mill_id: string;
          short_description: string;
          details_json: string;
          colours_json: string;
          sizes_json: string;
          default_colour: string;
          front_image: string;
          back_image: string;
          colour_images_json: string;
        }>;
      }).results || [];
    const aboutRows =
      (aboutRes as { results: Array<{ id: string; title: string; content: string }> }).results || [];
    const helpRows =
      (helpRes as { results: Array<{ id: string; title: string; content: string }> }).results || [];

    if (!settingRow && productsRows.length === 0 && categoriesRows.length === 0) {
      return jsonResponse({
        ok: true,
        d1Bound: true,
        schemaReady: true,
        hasData: false,
        content: null,
      });
    }

    const basePayload = safeJsonParse<Record<string, unknown>>(settingRow?.setting_value, {});

    const categories = categoriesRows.map((c) => ({
      id: c.id,
      name: c.name,
      image: c.image,
      countLabel: c.count_label,
      showOnHome: Boolean(c.show_on_home),
    }));

    const colours = coloursRows.map((c) => ({
      id: c.id,
      name: c.name,
      hex: c.hex,
      secondaryHex: c.secondary_hex,
      isCoreNine: Boolean(c.is_core_nine),
      note: c.note || '',
    }));

    const products = productsRows.map((p) => {
      const parsedColourMeta = safeJsonParse<Record<string, unknown>>(p.colour_images_json, {});
      const isWrappedMeta =
        parsedColourMeta &&
        typeof parsedColourMeta === 'object' &&
        'variantMap' in parsedColourMeta;

      const colourImages = isWrappedMeta
        ? (parsedColourMeta.variantMap as Record<string, unknown>) || {}
        : parsedColourMeta;

      return {
        id: p.id,
        slug: p.slug,
        name: p.name,
        gender: (p.gender === 'Men' ? 'Men' : 'Men') as 'Men',
        category: p.category,
        subCategory: p.sub_category || '',
        price: Number(p.price) || 0,
        isNew: Boolean(p.is_new),
        isBestseller: Boolean(p.is_bestseller),
        fabricBadge: p.fabric_badge || '',
        weightOrGauge: p.weight_or_gauge || '',
        composition: p.composition || '',
        care: p.care || '',
        millId: p.mill_id || '',
        modelNote: isWrappedMeta ? String(parsedColourMeta.modelNote || '') : '',
        shortDescription: p.short_description || '',
        details: safeJsonParse<string[]>(p.details_json, []),
        colours: safeJsonParse<string[]>(p.colours_json, []),
        sizes: safeJsonParse<string[]>(p.sizes_json, []),
        defaultColour: p.default_colour,
        frontImage: p.front_image,
        backImage: p.back_image,
        detailImage: isWrappedMeta ? String(parsedColourMeta.detailImage || '') : undefined,
        galleryImages: isWrappedMeta
          ? (parsedColourMeta.galleryImages as string[] | undefined)
          : undefined,
        preserveUploadedImage: isWrappedMeta
          ? Boolean(parsedColourMeta.preserveUploadedImage)
          : true,
        colourImages,
      };
    });

    const pagesObj = (basePayload.pages as Record<string, unknown>) || {};
    const reconstructedContent = {
      ...basePayload,
      ...(categories.length > 0 ? { categories } : {}),
      ...(colours.length > 0 ? { colours } : {}),
      products,
      pages: {
        ...pagesObj,
        aboutSections: aboutRows.map((r) => ({ id: r.id, title: r.title, content: r.content })),
        helpSections: helpRows.map((r) => ({ id: r.id, title: r.title, content: r.content })),
      },
    };

    const response = jsonResponse(
      {
        ok: true,
        d1Bound: true,
        schemaReady: true,
        hasData: true,
        updatedAt: settingRow?.updated_at || Date.now(),
        content: reconstructedContent,
      },
      200,
      'public, max-age=60, s-maxage=300'
    );

    if (cache) {
      await cache.put(cacheKey, response.clone());
    }
    return response;
  } catch {
    return jsonResponse({
      ok: true,
      d1Bound: true,
      schemaReady: false,
      hasData: false,
      content: null,
    });
  }
}

export async function onRequestPut({ request, env }: PagesContext): Promise<Response> {
  if (!env?.DB) {
    return jsonResponse(
      { ok: false, d1Bound: false, error: 'Database D1 chưa được gắn kết.' },
      503
    );
  }
  const db = env.DB;

  const authorized = await verifyServerAdminAuth(request, env);
  if (!authorized) {
    return jsonResponse({ ok: false, error: 'Không có quyền quản trị hợp lệ.' }, 401);
  }

  let body: { content?: Record<string, unknown> };
  try {
    body = (await request.json()) as { content?: Record<string, unknown> };
  } catch {
    return jsonResponse({ ok: false, error: 'Dữ liệu JSON không hợp lệ.' }, 400);
  }

  const content = body?.content;
  if (
    !content ||
    typeof content !== 'object' ||
    !Array.isArray(content.products) ||
    !Array.isArray(content.categories) ||
    !Array.isArray(content.colours) ||
    typeof content.brand !== 'object' ||
    typeof content.hero !== 'object'
  ) {
    return jsonResponse({ ok: false, error: 'Cấu trúc dữ liệu cửa hàng không hợp lệ.' }, 400);
  }

  if (content.products.length > 500 || content.categories.length > 100 || content.colours.length > 100) {
    return jsonResponse({ ok: false, error: 'Số lượng mục vượt quá giới hạn cho phép.' }, 400);
  }

  const now = Date.now();
  const pagesObj = (content.pages as Record<string, unknown>) || {};
  const aboutSections = Array.isArray(pagesObj.aboutSections)
    ? (pagesObj.aboutSections as Array<{ id: string; title: string; content: string }>)
    : [];
  const helpSections = Array.isArray(pagesObj.helpSections)
    ? (pagesObj.helpSections as Array<{ id: string; title: string; content: string }>)
    : [];

  const slimSettings = {
    brand: content.brand,
    hero: content.hero,
    sections: content.sections,
    mills: content.mills,
    testimonials: content.testimonials,
    pages: {
      ...pagesObj,
      aboutSections: [],
      helpSections: [],
    },
  };

  try {
    // Ensure default admin row exists if table is empty
    const adminUser = (request.headers.get('X-Admin-User') || DEFAULT_ADMIN_USER).trim();
    const adminHash = (request.headers.get('X-Admin-Hash') || DEFAULT_ADMIN_HASH).trim().toLowerCase();

    const anyAdmin = await db.prepare('SELECT id FROM admin_users LIMIT 1').first<{ id: string }>();
    if (!anyAdmin && isValidHashFormat(adminHash)) {
      await db
        .prepare(
          'INSERT OR IGNORE INTO admin_users (id, username, password_hash, role, updated_at) VALUES (?, ?, ?, ?, ?)'
        )
        .bind('admin-primary', adminUser, adminHash, 'admin', now)
        .run();
    }

    // 1. Settings
    await db
      .prepare(
        'INSERT INTO site_settings (setting_key, setting_value, updated_at) VALUES (?, ?, ?) ON CONFLICT(setting_key) DO UPDATE SET setting_value = excluded.setting_value, updated_at = excluded.updated_at'
      )
      .bind('brand_hero_sections', JSON.stringify(slimSettings), now)
      .run();

    // 2. Upsert colours & categories, replace about_sections & help_sections via batch
    const metaStatements: D1PreparedStatement[] = [
      db.prepare('DELETE FROM colours'),
      db.prepare('DELETE FROM about_sections'),
      db.prepare('DELETE FROM help_sections'),
    ];

    for (const c of content.colours as Array<Record<string, unknown>>) {
      const id = String(c.id || '').slice(0, 80);
      if (!id) continue;
      metaStatements.push(
        db
          .prepare(
            'INSERT INTO colours (id, name, hex, secondary_hex, is_core_nine, note) VALUES (?, ?, ?, ?, ?, ?)'
          )
          .bind(
            id,
            String(c.name || '').slice(0, 120),
            String(c.hex || '#141518').slice(0, 20),
            String(c.secondaryHex || c.hex || '#141518').slice(0, 20),
            c.isCoreNine ? 1 : 0,
            String(c.note || '').slice(0, 500)
          )
      );
    }

    const incomingCatIds = new Set<string>();
    (content.categories as Array<Record<string, unknown>>).forEach((cat, idx) => {
      const id = String(cat.id || '').slice(0, 80);
      if (!id) return;
      incomingCatIds.add(id);
      metaStatements.push(
        db
          .prepare(
            `INSERT INTO categories (id, name, image, count_label, show_on_home, sort_order)
             VALUES (?, ?, ?, ?, ?, ?)
             ON CONFLICT(id) DO UPDATE SET
               name = excluded.name,
               image = excluded.image,
               count_label = excluded.count_label,
               show_on_home = excluded.show_on_home,
               sort_order = excluded.sort_order`
          )
          .bind(
            id,
            String(cat.name || '').slice(0, 120),
            String(cat.image || ''),
            String(cat.countLabel || '0 sản phẩm').slice(0, 80),
            cat.showOnHome !== false ? 1 : 0,
            idx
          )
      );
    });

    aboutSections.forEach((sec, idx) => {
      const id = String(sec.id || `about-${idx}`).slice(0, 80);
      metaStatements.push(
        db
          .prepare('INSERT INTO about_sections (id, title, content, sort_order) VALUES (?, ?, ?, ?)')
          .bind(id, String(sec.title || '').slice(0, 200), String(sec.content || ''), idx)
      );
    });

    helpSections.forEach((sec, idx) => {
      const id = String(sec.id || `help-${idx}`).slice(0, 80);
      metaStatements.push(
        db
          .prepare('INSERT INTO help_sections (id, title, content, sort_order) VALUES (?, ?, ?, ?)')
          .bind(id, String(sec.title || '').slice(0, 200), String(sec.content || ''), idx)
      );
    });

    await db.batch(metaStatements);

    // 3. Upsert products and remove deleted products in safe per-product statements
    const products = content.products as Array<Record<string, unknown>>;
    const incomingIds = new Set<string>();

    const existingProductRows =
      (await db.prepare('SELECT id FROM products LIMIT 500').all<{ id: string }>()).results || [];

    for (let i = 0; i < products.length; i++) {
      const p = products[i];
      const id = String(p.id || `prod-${i}`).slice(0, 100);
      const slug = String(p.slug || id).slice(0, 140);
      incomingIds.add(id);

      const packedColourImages = {
        variantMap: p.colourImages || {},
        modelNote: String(p.modelNote || ''),
        detailImage: p.detailImage ? String(p.detailImage) : undefined,
        galleryImages: Array.isArray(p.galleryImages) ? p.galleryImages : undefined,
        preserveUploadedImage: p.preserveUploadedImage !== false,
      };

      await env.DB.prepare(
        `INSERT INTO products (
          id, slug, sku, name, gender, category, sub_category, price,
          is_new, is_bestseller, fabric_badge, weight_or_gauge, composition, care,
          mill_id, short_description, details_json, colours_json, sizes_json,
          default_colour, front_image, back_image, colour_images_json, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          slug = excluded.slug,
          name = excluded.name,
          gender = excluded.gender,
          category = excluded.category,
          sub_category = excluded.sub_category,
          price = excluded.price,
          is_new = excluded.is_new,
          is_bestseller = excluded.is_bestseller,
          fabric_badge = excluded.fabric_badge,
          weight_or_gauge = excluded.weight_or_gauge,
          composition = excluded.composition,
          care = excluded.care,
          mill_id = excluded.mill_id,
          short_description = excluded.short_description,
          details_json = excluded.details_json,
          colours_json = excluded.colours_json,
          sizes_json = excluded.sizes_json,
          default_colour = excluded.default_colour,
          front_image = excluded.front_image,
          back_image = excluded.back_image,
          colour_images_json = excluded.colour_images_json`
      )
        .bind(
          id,
          slug,
          id.slice(0, 64),
          String(p.name || 'Sản phẩm mới').slice(0, 200),
          'Men',
          String(p.category || 'Knitwear').slice(0, 80),
          String(p.subCategory || '').slice(0, 120),
          Number(p.price) || 0,
          p.isNew ? 1 : 0,
          p.isBestseller ? 1 : 0,
          String(p.fabricBadge || '').slice(0, 200),
          String(p.weightOrGauge || '').slice(0, 80),
          String(p.composition || '').slice(0, 300),
          String(p.care || '').slice(0, 300),
          String(p.millId || '').slice(0, 80),
          String(p.shortDescription || '').slice(0, 1000),
          JSON.stringify(Array.isArray(p.details) ? p.details : []),
          JSON.stringify(Array.isArray(p.colours) ? p.colours : []),
          JSON.stringify(Array.isArray(p.sizes) ? p.sizes : []),
          String(p.defaultColour || 'oxblood').slice(0, 80),
          String(p.frontImage || ''),
          String(p.backImage || ''),
          JSON.stringify(packedColourImages),
          now - i
        )
        .run();
    }

    const toDelete = existingProductRows.filter((row) => !incomingIds.has(row.id));
    if (toDelete.length > 0) {
      await db.batch(
        toDelete.map((row) => db.prepare('DELETE FROM products WHERE id = ?').bind(row.id))
      );
    }

    // Delete obsolete categories after products have been updated
    const existingCatRows =
      (await db.prepare('SELECT id FROM categories LIMIT 100').all<{ id: string }>()).results || [];
    const catsToDelete = existingCatRows.filter((row) => !incomingCatIds.has(row.id));
    if (catsToDelete.length > 0) {
      await db.batch(
        catsToDelete.map((row) => db.prepare('DELETE FROM categories WHERE id = ?').bind(row.id))
      );
    }

    // Invalidate Edge Cache
    const url = new URL(request.url);
    const cache = getDefaultCache();
    if (cache) {
      await cache.delete(new Request(`${url.origin}/api/site-content`, { method: 'GET' }));
    }

    return jsonResponse({ ok: true, d1Bound: true, savedAt: now, productCount: products.length });
  } catch {
    return jsonResponse(
      { ok: false, error: 'Không thể lưu dữ liệu vào cơ sở dữ liệu D1. Vui lòng kiểm tra schema.' },
      500
    );
  }
}

export async function onRequestPost({ request, env }: PagesContext): Promise<Response> {
  if (!env?.DB) {
    return jsonResponse(
      { ok: false, d1Bound: false, error: 'Database D1 chưa được gắn kết.' },
      503
    );
  }
  const db = env.DB;

  const authorized = await verifyServerAdminAuth(request, env);
  if (!authorized) {
    return jsonResponse({ ok: false, error: 'Không có quyền quản trị hợp lệ.' }, 401);
  }

  let body: { action?: string; content?: Record<string, unknown> };
  try {
    body = (await request.json()) as { action?: string; content?: Record<string, unknown> };
  } catch {
    return jsonResponse({ ok: false, error: 'Dữ liệu JSON không hợp lệ.' }, 400);
  }

  const now = Date.now();

  if (body.action === 'save-baseline') {
    const content = body.content;
    if (!content || typeof content !== 'object' || !Array.isArray(content.products)) {
      return jsonResponse({ ok: false, error: 'Dữ liệu bản mặc định không hợp lệ.' }, 400);
    }

    try {
      const serialized = JSON.stringify(content);
      const CHUNK_SIZE = 320_000;
      const chunkCount = Math.max(1, Math.ceil(serialized.length / CHUNK_SIZE));
      if (chunkCount > 60) {
        return jsonResponse({ ok: false, error: 'Dung lượng bản mặc định vượt giới hạn cho phép.' }, 400);
      }

      // Clear previous baseline chunks
      await db
        .prepare("DELETE FROM site_settings WHERE setting_key = ? OR setting_key LIKE 'baseline_chunk_%'")
        .bind('baseline_meta')
        .run();

      const meta = {
        chunkCount,
        savedAt: new Date(now).toLocaleString('vi-VN'),
        productCount: content.products.length,
        categoryCount: Array.isArray(content.categories) ? content.categories.length : 0,
      };

      const stmts: D1PreparedStatement[] = [
        db
          .prepare('INSERT INTO site_settings (setting_key, setting_value, updated_at) VALUES (?, ?, ?)')
          .bind('baseline_meta', JSON.stringify(meta), now),
      ];

      for (let i = 0; i < chunkCount; i++) {
        const chunk = serialized.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE);
        stmts.push(
          db
            .prepare('INSERT INTO site_settings (setting_key, setting_value, updated_at) VALUES (?, ?, ?)')
            .bind(`baseline_chunk_${i}`, chunk, now)
        );
      }

      // Batch in groups of 10 to stay well under D1 single-batch payload limit
      for (let i = 0; i < stmts.length; i += 10) {
        await db.batch(stmts.slice(i, i + 10));
      }

      return jsonResponse({ ok: true, d1Bound: true, meta });
    } catch {
      return jsonResponse({ ok: false, error: 'Không thể lưu bản mặc định lên D1.' }, 500);
    }
  }

  if (body.action === 'restore-baseline') {
    try {
      const metaRow = await db
        .prepare('SELECT setting_value FROM site_settings WHERE setting_key = ? LIMIT 1')
        .bind('baseline_meta')
        .first<{ setting_value: string }>();

      if (!metaRow) {
        return jsonResponse({ ok: false, hasBaseline: false, error: 'Chưa có bản mặc định lưu trên D1.' }, 404);
      }

      const meta = safeJsonParse<{ chunkCount?: number }>(metaRow.setting_value, {});
      const chunkCount = Math.min(Number(meta.chunkCount) || 0, 60);
      if (chunkCount <= 0) {
        return jsonResponse({ ok: false, hasBaseline: false, error: 'Bản mặc định trên D1 bị lỗi.' }, 400);
      }

      const keys = Array.from({ length: chunkCount }, (_, i) => `baseline_chunk_${i}`);
      const placeholders = keys.map(() => '?').join(', ');
      const rows =
        (
          await db
            .prepare(
              `SELECT setting_key, setting_value FROM site_settings WHERE setting_key IN (${placeholders}) LIMIT 60`
            )
            .bind(...keys)
            .all<{ setting_key: string; setting_value: string }>()
        ).results || [];

      const byKey = new Map(rows.map((r) => [r.setting_key, r.setting_value]));
      let fullJson = '';
      for (let i = 0; i < chunkCount; i++) {
        const part = byKey.get(`baseline_chunk_${i}`);
        if (typeof part !== 'string') {
          return jsonResponse({ ok: false, error: 'Thiếu dữ liệu bản mặc định trên D1.' }, 500);
        }
        fullJson += part;
      }

      const parsed = JSON.parse(fullJson) as Record<string, unknown>;
      return jsonResponse({ ok: true, d1Bound: true, hasBaseline: true, content: parsed });
    } catch {
      return jsonResponse({ ok: false, error: 'Không thể khôi phục bản mặc định từ D1.' }, 500);
    }
  }

  return jsonResponse({ ok: false, error: 'Hành động không hợp lệ.' }, 400);
}

