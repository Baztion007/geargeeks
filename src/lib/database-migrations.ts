export const DATABASE_MIGRATIONS = [
  'ALTER TABLE Product ADD COLUMN affiliateUrl TEXT DEFAULT ""',
  'ALTER TABLE Product ADD COLUMN priceUrl TEXT DEFAULT ""',
  'ALTER TABLE Product ADD COLUMN subcategory TEXT DEFAULT ""',
  'ALTER TABLE Product ADD COLUMN bestFor TEXT DEFAULT "[]"',
  'ALTER TABLE Product ADD COLUMN summary TEXT DEFAULT ""',
  'ALTER TABLE Product ADD COLUMN fullReview TEXT DEFAULT ""',
  'ALTER TABLE Product ADD COLUMN whoIsItFor TEXT DEFAULT ""',
  'ALTER TABLE Product ADD COLUMN whoShouldSkip TEXT DEFAULT ""',
  'ALTER TABLE Product ADD COLUMN specifications TEXT DEFAULT "{}"',
  'ALTER TABLE Product ADD COLUMN relatedProducts TEXT DEFAULT "[]"',
  'ALTER TABLE Product ADD COLUMN researchSources TEXT DEFAULT "[]"',
  'ALTER TABLE Product ADD COLUMN ratingMethod TEXT DEFAULT ""',
  "ALTER TABLE Product ADD COLUMN contentOrigin TEXT DEFAULT 'legacy'",
  'ALTER TABLE Product ADD COLUMN modelIdentifier TEXT DEFAULT ""',
  'ALTER TABLE Product ADD COLUMN authorSlug TEXT DEFAULT "alex-rivera"',
  'ALTER TABLE Product ADD COLUMN reviewStatus TEXT DEFAULT "new"',
  'ALTER TABLE Product ADD COLUMN gallery TEXT DEFAULT "[]"',
  'ALTER TABLE Product ADD COLUMN features TEXT DEFAULT "{}"',
  'ALTER TABLE Product ADD COLUMN pros TEXT DEFAULT "[]"',
  'ALTER TABLE Product ADD COLUMN cons TEXT DEFAULT "[]"',
  'ALTER TABLE Product ADD COLUMN ratingBreakdown TEXT DEFAULT "{}"',
  'ALTER TABLE Product ADD COLUMN tags TEXT DEFAULT "[]"',
  'ALTER TABLE Product ADD COLUMN asin TEXT DEFAULT ""',
  'ALTER TABLE Product ADD COLUMN merchant TEXT DEFAULT "amazon"',
  'ALTER TABLE Product ADD COLUMN publishedAt TEXT DEFAULT ""',
  'ALTER TABLE Product ADD COLUMN updatedAt TEXT DEFAULT ""',
  'ALTER TABLE BrandDB ADD COLUMN founded TEXT',
  'ALTER TABLE BrandDB ADD COLUMN headquarters TEXT',
  'ALTER TABLE BrandDB ADD COLUMN website TEXT',
  'ALTER TABLE BrandDB ADD COLUMN categories TEXT DEFAULT "[]"',
  'ALTER TABLE BrandDB ADD COLUMN productCount INTEGER DEFAULT 0',
  'ALTER TABLE BlogPost ADD COLUMN authorSlug TEXT DEFAULT ""',
  'ALTER TABLE BlogPost ADD COLUMN tags TEXT DEFAULT "[]"',
  'ALTER TABLE BlogPost ADD COLUMN readingTime INTEGER DEFAULT 5',
  'ALTER TABLE BlogPost ADD COLUMN sources TEXT DEFAULT "[]"',
  "ALTER TABLE BlogPost ADD COLUMN contentOrigin TEXT DEFAULT 'legacy'",
  'ALTER TABLE contact_messages ADD COLUMN ip_address TEXT',
] as const;

export interface DatabaseMigrationReport {
  applied: string[];
  skipped: string[];
  errors: string[];
}

function migrationLabel(sql: string): string {
  const match = sql.match(/ALTER TABLE (\w+) ADD COLUMN (\w+)/i);
  return match ? match[2] + ' on ' + match[1] : 'database migration';
}

function isAlreadyApplied(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  const normalized = message.toLowerCase();
  return normalized.includes('duplicate column') || normalized.includes('already exists');
}

/** Apply additive, data-preserving migrations. Existing columns are safe no-ops. */
export async function applyDatabaseMigrations(
  execute: (sql: string) => Promise<unknown>,
): Promise<DatabaseMigrationReport> {
  const report: DatabaseMigrationReport = { applied: [], skipped: [], errors: [] };
  for (const sql of DATABASE_MIGRATIONS) {
    const label = migrationLabel(sql);
    try {
      await execute(sql);
      report.applied.push(label);
    } catch (error) {
      if (isAlreadyApplied(error)) {
        report.skipped.push(label);
      } else {
        const message = error instanceof Error ? error.message : String(error);
        report.errors.push(label + ': ' + message);
      }
    }
  }
  return report;
}
