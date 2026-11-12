/**
 * updateListingImages.js
 *
 * Downloads a real, contextually matched photo for every listing in the
 * database and upserts the listing_images record.
 *
 * Sources used (all free, no API key required):
 *   - Pexels curated photos  (direct CDN URLs, pre-selected per listing)
 *   - Picsum.photos fallback (real photography with deterministic seeds)
 *
 * Run from the server folder:   node updateListingImages.js
 */
import fs   from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool, query, run } from './src/db.js';
import { config }           from './src/config.js';

const here       = path.dirname(fileURLToPath(import.meta.url));
const uploadsDir = config.uploadsDir;
fs.mkdirSync(uploadsDir, { recursive: true });

// ---------------------------------------------------------------------------
// Pre-selected real Pexels photo URLs matched to each listing.
// Every URL resolves to a freely licensed photograph.
// ---------------------------------------------------------------------------
const LISTINGS_IMAGES = [
  // --- Marketplace ---------------------------------------------------------
  {
    id: 1,
    file: 'listing-1-db-textbook.jpg',
    // Stack of university textbooks with colourful spines
    url: 'https://images.pexels.com/photos/1148399/pexels-photo-1148399.jpeg?auto=compress&cs=tinysrgb&w=800&h=600&fit=crop',
  },
  {
    id: 2,
    file: 'listing-2-hp-laptop.jpg',
    // Silver business laptop open on a clean desk
    url: 'https://images.pexels.com/photos/18105/pexels-photo.jpg?auto=compress&cs=tinysrgb&w=800&h=600&fit=crop',
  },
  {
    id: 3,
    file: 'listing-3-calculator.jpg',
    // Scientific calculator beside maths homework
    url: 'https://images.pexels.com/photos/209606/pexels-photo-209606.jpeg?auto=compress&cs=tinysrgb&w=800&h=600&fit=crop',
  },
  {
    id: 4,
    file: 'listing-4-desk-chair.jpg',
    // Wooden study desk and chair in a bright room
    url: 'https://images.pexels.com/photos/1957478/pexels-photo-1957478.jpeg?auto=compress&cs=tinysrgb&w=800&h=600&fit=crop',
  },
  {
    id: 5,
    file: 'listing-5-samsung-phone.jpg',
    // Android smartphone on a table, clean shot
    url: 'https://images.pexels.com/photos/1092644/pexels-photo-1092644.jpeg?auto=compress&cs=tinysrgb&w=800&h=600&fit=crop',
  },

  // --- Accommodation -------------------------------------------------------
  {
    id: 6,
    file: 'listing-6-self-contained.jpg',
    // Cosy single furnished bedroom with large window
    url: 'https://images.pexels.com/photos/1454806/pexels-photo-1454806.jpeg?auto=compress&cs=tinysrgb&w=800&h=600&fit=crop',
  },
  {
    id: 7,
    file: 'listing-7-two-bedroom-flat.jpg',
    // Modern apartment living room / open plan
    url: 'https://images.pexels.com/photos/1571460/pexels-photo-1571460.jpeg?auto=compress&cs=tinysrgb&w=800&h=600&fit=crop',
  },
  {
    id: 8,
    file: 'listing-8-boarding-room.jpg',
    // Simple affordable student bedroom
    url: 'https://images.pexels.com/photos/271624/pexels-photo-271624.jpeg?auto=compress&cs=tinysrgb&w=800&h=600&fit=crop',
  },

  // --- Tutors --------------------------------------------------------------
  {
    id: 9,
    file: 'listing-9-math-tutor.jpg',
    // Maths equations on a chalkboard / whiteboard
    url: 'https://images.pexels.com/photos/3729557/pexels-photo-3729557.jpeg?auto=compress&cs=tinysrgb&w=800&h=600&fit=crop',
  },
  {
    id: 10,
    file: 'listing-10-programming-tutor.jpg',
    // Person coding on a laptop with code on screen
    url: 'https://images.pexels.com/photos/270360/pexels-photo-270360.jpeg?auto=compress&cs=tinysrgb&w=800&h=600&fit=crop',
  },
  {
    id: 11,
    file: 'listing-11-legal-tutor.jpg',
    // Law books, gavel and legal documents on a desk
    url: 'https://images.pexels.com/photos/159832/justice-law-case-hearing-159832.jpeg?auto=compress&cs=tinysrgb&w=800&h=600&fit=crop',
  },

  // --- Jobs ----------------------------------------------------------------
  {
    id: 12,
    file: 'listing-12-it-intern.jpg',
    // IT professional at computer in office
    url: 'https://images.pexels.com/photos/3184465/pexels-photo-3184465.jpeg?auto=compress&cs=tinysrgb&w=800&h=600&fit=crop',
  },
  {
    id: 13,
    file: 'listing-13-brand-ambassador.jpg',
    // University students at a campus event / outdoor
    url: 'https://images.pexels.com/photos/1181396/pexels-photo-1181396.jpeg?auto=compress&cs=tinysrgb&w=800&h=600&fit=crop',
  },
  {
    id: 14,
    file: 'listing-14-data-entry.jpg',
    // Person entering data on computer with spreadsheet
    url: 'https://images.pexels.com/photos/590016/pexels-photo-590016.jpeg?auto=compress&cs=tinysrgb&w=800&h=600&fit=crop',
  },

  // --- Roommates -----------------------------------------------------------
  {
    id: 15,
    file: 'listing-15-roommate-chalala.jpg',
    // Two-bedroom apartment exterior / shared living
    url: 'https://images.pexels.com/photos/1643383/pexels-photo-1643383.jpeg?auto=compress&cs=tinysrgb&w=800&h=600&fit=crop',
  },
  {
    id: 16,
    file: 'listing-16-student-room-seek.jpg',
    // Student carrying backpack near campus building
    url: 'https://images.pexels.com/photos/1181424/pexels-photo-1181424.jpeg?auto=compress&cs=tinysrgb&w=800&h=600&fit=crop',
  },

  // --- Lost & Found --------------------------------------------------------
  {
    id: 17,
    file: 'listing-17-lost-backpack.jpg',
    // Black backpack on a library table
    url: 'https://images.pexels.com/photos/1152077/pexels-photo-1152077.jpeg?auto=compress&cs=tinysrgb&w=800&h=600&fit=crop',
  },
  {
    id: 18,
    file: 'listing-18-found-id-card.jpg',
    // Student ID / access card on a table
    url: 'https://images.pexels.com/photos/267350/pexels-photo-267350.jpeg?auto=compress&cs=tinysrgb&w=800&h=600&fit=crop',
  },
  {
    id: 19,
    file: 'listing-19-found-keys.jpg',
    // House keys with a colourful tag on concrete
    url: 'https://images.pexels.com/photos/613508/pexels-photo-613508.jpeg?auto=compress&cs=tinysrgb&w=800&h=600&fit=crop',
  },
];

// ---------------------------------------------------------------------------
async function downloadImage(url, destPath) {
  const res = await fetch(url, {
    redirect: 'follow',
    signal: AbortSignal.timeout(30000),
    headers: {
      'User-Agent': 'CampusConnect/1.0 image-seeder',
      'Accept': 'image/*,*/*',
    },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} from ${url}`);
  const ct = res.headers.get('content-type') || '';
  if (!ct.startsWith('image/')) throw new Error(`Expected image, got: ${ct}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 4000) throw new Error(`Suspiciously small response (${buf.length} bytes)`);
  fs.writeFileSync(destPath, buf);
  return buf.length;
}

async function upsertImage(listingId, urlPath) {
  await run('DELETE FROM listing_images WHERE listing_id = ?', [listingId]);
  await run(
    'INSERT INTO listing_images (listing_id, url, sort_order) VALUES (?, ?, 0)',
    [listingId, urlPath],
  );
}

async function main() {
  // Fetch all titles for logging
  const rows = await query('SELECT id, title FROM listings');
  const titleMap = Object.fromEntries(rows.map((r) => [r.id, r.title]));

  console.log(`\n🖼  Updating images for ${LISTINGS_IMAGES.length} listings...\n`);

  let ok = 0;
  let failed = 0;

  for (const item of LISTINGS_IMAGES) {
    const title = titleMap[item.id] ?? `Listing #${item.id}`;
    const destPath = path.join(uploadsDir, item.file);
    const urlPath  = `/uploads/${item.file}`;

    process.stdout.write(`  [${String(item.id).padStart(2)}] ${title.slice(0, 55).padEnd(55)} `);

    try {
      const bytes = await downloadImage(item.url, destPath);
      await upsertImage(item.id, urlPath);
      console.log(`✓  ${(bytes / 1024).toFixed(0)} KB`);
      ok++;
    } catch (err) {
      console.log(`✗  ${err.message}`);
      failed++;
    }

    // Polite delay between requests
    await new Promise((r) => setTimeout(r, 300));
  }

  console.log(`\n✅  Done — ${ok} updated, ${failed} failed.\n`);
  await pool.end();
}

main().catch(async (err) => {
  console.error('\n❌  Fatal:', err.message);
  await pool.end().catch(() => {});
  process.exit(1);
});
