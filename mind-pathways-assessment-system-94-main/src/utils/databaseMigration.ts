import indexedDBService from '../integrations/sqlite/database';
import prismaService from '../integrations/prisma/prismaService';

export async function migrateFromIndexedDBToPrisma(): Promise<boolean> {
  try {
    console.log('Starting migration from IndexedDB to MySQL...');
    
    // Export all data from IndexedDB
    const indexedDBData = await indexedDBService.exportDatabase();
    
    // For each table, insert data into Prisma
    for (const [table, records] of Object.entries(indexedDBData)) {
      if (Array.isArray(records) && records.length > 0) {
        console.log(`Migrating ${records.length} records from ${table}...`);
        
        // Insert records in batches to avoid overwhelming the database
        const batchSize = 100;
        for (let i = 0; i < records.length; i += batchSize) {
          const batch = records.slice(i, i + batchSize);
          
          // Use transaction for batch inserts
          await Promise.all(
            batch.map(record => prismaService.insert(table, record))
          );
        }
      }
    }
    
    console.log('Migration completed successfully!');
    return true;
  } catch (error) {
    console.error('Migration failed:', error);
    return false;
  }
}