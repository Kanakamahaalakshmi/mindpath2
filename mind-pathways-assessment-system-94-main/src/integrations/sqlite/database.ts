// SQLite/IndexedDB service for local database operations

interface Credential {
  id?: string;
  gmail: string;
  password: string;
  role: string;
  password_changed?: boolean;
  name?: string;
}

interface AuthResult {
  success: boolean;
  requiresPasswordChange?: boolean;
  error?: string;
  user?: {
    id: string;
    gmail: string;
    role: string;
    name?: string;
  };
}

class IndexedDBService {
  private dbName = 'mindPathwaysDB';
  private dbVersion = 2; // Increment version to trigger onupgradeneeded
  private db: IDBDatabase | null = null;

  constructor() {
    this.initDatabase();
  }

  private async initDatabase(): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.dbVersion);

      request.onerror = (event) => {
        console.error('Error opening database:', event);
        reject(new Error('Could not open database'));
      };

      request.onsuccess = async (event) => {
        this.db = (event.target as IDBOpenDBRequest).result;
        console.log('Database opened successfully');
        
        // Seed initial data if needed
        try {
          await this.seedInitialData();
        } catch (error) {
          console.error('Error seeding initial data:', error);
        }
        
        resolve();
      };

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;

        // Create credentials store
        if (!db.objectStoreNames.contains('credentials')) {
          const credentialsStore = db.createObjectStore('credentials', { keyPath: 'id', autoIncrement: true });
          credentialsStore.createIndex('gmail', 'gmail', { unique: true });
          credentialsStore.createIndex('role', 'role', { unique: false });
        }

        // Create other stores as needed
        const storeNames = [
          'students',
          'mentors',
          'counselors',
          'personality_questions',
          'personality_responses',
          'personality_results',
          'counseling_assessments',
          'admin_portal_data'
        ];

        storeNames.forEach(storeName => {
          if (!db.objectStoreNames.contains(storeName)) {
            db.createObjectStore(storeName, { keyPath: 'id', autoIncrement: true });
          }
        });
      };
    });
  }

  private async ensureDbConnection(): Promise<IDBDatabase> {
    if (this.db) return this.db;
    await this.initDatabase();
    if (!this.db) throw new Error('Database connection failed');
    return this.db;
  }

  // Insert credentials
  public async insertCredentials(credentials: Credential[]): Promise<boolean> {
    try {
      const db = await this.ensureDbConnection();
      const transaction = db.transaction(['credentials'], 'readwrite');
      const store = transaction.objectStore('credentials');

      // Generate UUIDs for credentials without IDs
      const preparedCredentials = credentials.map(cred => ({
        ...cred,
        id: cred.id || crypto.randomUUID(),
        password_changed: cred.password_changed || false,
        name: cred.name || cred.gmail.split('@')[0]
      }));

      // Insert each credential
      for (const credential of preparedCredentials) {
        await new Promise<void>((resolve, reject) => {
          const request = store.add(credential);
          request.onsuccess = () => resolve();
          request.onerror = (event) => {
            console.error('Error inserting credential:', event);
            reject(new Error('Failed to insert credential'));
          };
        });
      }

      return true;
    } catch (error) {
      console.error('Error inserting credentials:', error);
      return false;
    }
  }

  // Authenticate user
  public async authenticateUser(gmail: string, password: string, role: string): Promise<AuthResult> {
    try {
      const db = await this.ensureDbConnection();
      const transaction = db.transaction(['credentials'], 'readonly');
      const store = transaction.objectStore('credentials');
      const index = store.index('gmail');

      return new Promise((resolve) => {
        const request = index.get(gmail.toLowerCase());

        request.onsuccess = () => {
          const credential = request.result;

          if (!credential) {
            resolve({
              success: false,
              error: 'User not found'
            });
            return;
          }

          if (credential.password !== password) {
            resolve({
              success: false,
              error: 'Invalid password'
            });
            return;
          }

          if (credential.role !== role.toLowerCase()) {
            resolve({
              success: false,
              error: `Invalid role. User is not a ${role}.`
            });
            return;
          }

          resolve({
            success: true,
            requiresPasswordChange: !credential.password_changed,
            user: {
              id: credential.id,
              gmail: credential.gmail,
              role: credential.role,
              name: credential.name
            }
          });
        };

        request.onerror = () => {
          resolve({
            success: false,
            error: 'Database error during authentication'
          });
        };
      });
    } catch (error) {
      console.error('Authentication error:', error);
      return {
        success: false,
        error: 'Authentication failed'
      };
    }
  }

  // Change user password
  public async changeUserPassword(userId: string, currentPassword: string, newPassword: string): Promise<{ success: boolean; error?: string }> {
    try {
      const db = await this.ensureDbConnection();
      const transaction = db.transaction(['credentials'], 'readwrite');
      const store = transaction.objectStore('credentials');

      return new Promise((resolve) => {
        const getRequest = store.get(userId);

        getRequest.onsuccess = () => {
          const credential = getRequest.result;

          if (!credential) {
            resolve({
              success: false,
              error: 'User not found'
            });
            return;
          }

          if (credential.password !== currentPassword) {
            resolve({
              success: false,
              error: 'Current password is incorrect'
            });
            return;
          }

          // Update the password and mark it as changed
          credential.password = newPassword;
          credential.password_changed = true;
          credential.updated_at = new Date().toISOString();

          const putRequest = store.put(credential);

          putRequest.onsuccess = () => {
            resolve({
              success: true
            });
          };

          putRequest.onerror = () => {
            resolve({
              success: false,
              error: 'Failed to update password in database'
            });
          };
        };

        getRequest.onerror = () => {
          resolve({
            success: false,
            error: 'Database error while fetching user'
          });
        };
      });
    } catch (error) {
      console.error('Password change error:', error);
      return {
        success: false,
        error: 'Password change failed'
      };
    }
  }

  // Get all credentials
  public async getCredentials(): Promise<Credential[]> {
    try {
      const db = await this.ensureDbConnection();
      const transaction = db.transaction(['credentials'], 'readonly');
      const store = transaction.objectStore('credentials');

      return new Promise((resolve) => {
        const request = store.getAll();

        request.onsuccess = () => {
          resolve(request.result);
        };

        request.onerror = () => {
          console.error('Error getting credentials');
          resolve([]);
        };
      });
    } catch (error) {
      console.error('Error getting credentials:', error);
      return [];
    }
  }

  // Get mentors
  public async getMentors(): Promise<any[]> {
    try {
      const db = await this.ensureDbConnection();
      const transaction = db.transaction(['credentials'], 'readonly');
      const store = transaction.objectStore('credentials');
      const index = store.index('role');

      return new Promise((resolve) => {
        const request = index.getAll('mentor');

        request.onsuccess = () => {
          resolve(request.result);
        };

        request.onerror = () => {
          console.error('Error getting mentors');
          resolve([]);
        };
      });
    } catch (error) {
      console.error('Error getting mentors:', error);
      return [];
    }
  }

  // Get students
  public async getStudents(): Promise<any[]> {
    try {
      const db = await this.ensureDbConnection();
      const transaction = db.transaction(['credentials'], 'readonly');
      const store = transaction.objectStore('credentials');
      const index = store.index('role');

      return new Promise((resolve) => {
        const request = index.getAll('student');

        request.onsuccess = () => {
          resolve(request.result);
        };

        request.onerror = () => {
          console.error('Error getting students');
          resolve([]);
        };
      });
    } catch (error) {
      console.error('Error getting students:', error);
      return [];
    }
  }

  // Get counselors
  public async getCounselors(): Promise<any[]> {
    try {
      const db = await this.ensureDbConnection();
      const transaction = db.transaction(['credentials'], 'readonly');
      const store = transaction.objectStore('credentials');
      const index = store.index('role');

      return new Promise((resolve) => {
        const request = index.getAll('counselor');

        request.onsuccess = () => {
          resolve(request.result);
        };

        request.onerror = () => {
          console.error('Error getting counselors');
          resolve([]);
        };
      });
    } catch (error) {
      console.error('Error getting counselors:', error);
      return [];
    }
  }

  // Get admin portal data
  public async getAdminPortalData(): Promise<any[]> {
    try {
      const db = await this.ensureDbConnection();
      const transaction = db.transaction(['admin_portal_data'], 'readonly');
      const store = transaction.objectStore('admin_portal_data');

      return new Promise((resolve) => {
        const request = store.getAll();

        request.onsuccess = () => {
          resolve(request.result);
        };

        request.onerror = () => {
          console.error('Error getting admin portal data');
          resolve([]);
        };
      });
    } catch (error) {
      console.error('Error getting admin portal data:', error);
      return [];
    }
  }

  // Get personality results
  public async getPersonalityResults(): Promise<any[]> {
    try {
      const db = await this.ensureDbConnection();
      const transaction = db.transaction(['personality_results'], 'readonly');
      const store = transaction.objectStore('personality_results');

      return new Promise((resolve) => {
        const request = store.getAll();

        request.onsuccess = () => {
          resolve(request.result);
        };

        request.onerror = () => {
          console.error('Error getting personality results');
          resolve([]);
        };
      });
    } catch (error) {
      console.error('Error getting personality results:', error);
      return [];
    }
  }

  // Get counseling assessments
  public async getCounselingAssessments(): Promise<any[]> {
    try {
      const db = await this.ensureDbConnection();
      const transaction = db.transaction(['counseling_assessments'], 'readonly');
      const store = transaction.objectStore('counseling_assessments');

      return new Promise((resolve) => {
        const request = store.getAll();

        request.onsuccess = () => {
          resolve(request.result);
        };

        request.onerror = () => {
          console.error('Error getting counseling assessments');
          resolve([]);
        };
      });
    } catch (error) {
      console.error('Error getting counseling assessments:', error);
      return [];
    }
  }

  // Seed database with initial admin credentials
  public async seedInitialData(): Promise<boolean> {
    try {
      // Check if admin already exists
      const existingCredentials = await this.getCredentials();
      const adminExists = existingCredentials.some(cred => cred.role === 'admin');
      
      if (!adminExists) {
        console.log('Seeding database with initial admin credentials...');
        const adminCredentials = [{
          id: crypto.randomUUID(),
          gmail: 'admin@mindpathways.com',
          password: 'admin123',
          role: 'admin',
          password_changed: false,
          name: 'Administrator'
        }];
        
        const success = await this.insertCredentials(adminCredentials);
        if (success) {
          console.log('Admin credentials created successfully');
        }
        return success;
      }
      
      return true; // Admin already exists
    } catch (error) {
      console.error('Error seeding initial data:', error);
      return false;
    }
  }

  // Export database (for migration)
  public async exportDatabase(): Promise<Record<string, any[]>> {
    try {
      const db = await this.ensureDbConnection();
      const exportData: Record<string, any[]> = {};

      // Get all store names
      const storeNames = Array.from(db.objectStoreNames);

      // Export data from each store
      for (const storeName of storeNames) {
        const transaction = db.transaction([storeName], 'readonly');
        const store = transaction.objectStore(storeName);

        const data = await new Promise<any[]>((resolve) => {
          const request = store.getAll();

          request.onsuccess = () => {
            resolve(request.result);
          };

          request.onerror = () => {
            console.error(`Error exporting ${storeName}`);
            resolve([]);
          };
        });

        exportData[storeName] = data;
      }

      return exportData;
    } catch (error) {
      console.error('Error exporting database:', error);
      return {};
    }
  }
}

const indexedDBService = new IndexedDBService();
export default indexedDBService;