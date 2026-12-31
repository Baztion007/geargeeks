import { applyDatabaseMigrations, DATABASE_MIGRATIONS } from './database-migrations';

const executed: string[] = [];
const report = await applyDatabaseMigrations(async (sql) => {
  executed.push(sql);
  if (sql.includes('BlogPost ADD COLUMN sources')) throw new Error('duplicate column name: sources');
});
if (executed.length !== DATABASE_MIGRATIONS.length) throw new Error('Every additive migration should be attempted.');
if (!report.skipped.includes('sources on BlogPost')) throw new Error('Existing BlogPost.sources should be treated as an idempotent no-op.');
if (report.errors.length !== 0) throw new Error('Duplicate-column errors must not fail migrations.');
if (!report.applied.includes('affiliateUrl on Product')) throw new Error('New columns should be reported as applied.');
if (!report.applied.includes('researchSources on Product') || !report.applied.includes('ratingMethod on Product')) throw new Error('Product research evidence columns should be added through safe additive migrations.');
const researchSkipped = await applyDatabaseMigrations(async (sql) => {
  if (sql.includes('Product ADD COLUMN researchSources') || sql.includes('Product ADD COLUMN ratingMethod')) throw new Error('duplicate column name');
});
if (!researchSkipped.skipped.includes('researchSources on Product') || !researchSkipped.skipped.includes('ratingMethod on Product')) throw new Error('Research evidence migrations must safely skip columns that already exist.');

const failed = await applyDatabaseMigrations(async (sql) => {
  if (sql.includes('BlogPost ADD COLUMN sources')) throw new Error('permission denied');
});
if (!failed.errors.some((message) => message.includes('sources on BlogPost') && message.includes('permission denied'))) {
  throw new Error('Unexpected migration failures must be surfaced to the caller.');
}
console.log('Database migration tests passed.');
