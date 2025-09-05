import { PrismaClient } from '@prisma/client';

class PrismaService {
  private prisma: PrismaClient;

  constructor() {
    this.prisma = new PrismaClient();
    this.initDatabase();
  }

  private async initDatabase(): Promise<void> {
    try {
      // Check connection
      await this.prisma.$connect();
      console.log('Connected to PostgreSQL database');
      
      // Insert initial data if needed
      await this.insertInitialData();
    } catch (error) {
      console.error('Failed to connect to database:', error);
    }
  }

  private async insertInitialData(): Promise<void> {
    try {
      // Insert default admin credentials if they don't exist
      const adminExists = await this.prisma.credential.findFirst({
        where: { role: 'admin' }
      });
      
      if (!adminExists) {
        await this.prisma.credential.create({
          data: {
            gmail: 'admin@mindpathways.com',
            password: 'admin123', // This should be hashed in production
            role: 'admin',
            password_changed: false
          }
        });
        console.log('Admin user created successfully');
      } else {
        console.log('Admin user already exists');
      }
    } catch (error) {
      console.error('Error inserting initial data:', error);
    }

    // Insert sample personality questions if they don't exist
    const questionsExist = await this.prisma.personalityQuestion.findFirst();
    
    if (!questionsExist) {
      const sampleQuestions = [
        { text: 'I am the life of the party', category: 'extraversion', order: 1, reverse: false },
        { text: 'I sympathize with others\' feelings', category: 'agreeableness', order: 2, reverse: false },
        { text: 'I get chores done right away', category: 'conscientiousness', order: 3, reverse: false },
        { text: 'I have frequent mood swings', category: 'neuroticism', order: 4, reverse: false },
        { text: 'I have a vivid imagination', category: 'openness', order: 5, reverse: false },
      ];

      for (const q of sampleQuestions) {
        await this.prisma.personalityQuestion.create({
          data: {
            question_text: q.text,
            trait_category: q.category,
            question_order: q.order,
            is_reverse_scored: q.reverse
          }
        });
      }
    }
  }

  // Generic query methods
  async select(table: string, where?: any, orderBy?: string): Promise<any[]> {
    const model = this.getModelForTable(table);
    
    const orderByObj = orderBy ? this.parseOrderBy(orderBy) : undefined;
    
    return this.prisma[model].findMany({
      where,
      orderBy: orderByObj
    });
  }

  async insert(table: string, data: any): Promise<any> {
    const model = this.getModelForTable(table);
    
    return this.prisma[model].create({
      data
    });
  }

  async update(table: string, data: any, where: any): Promise<boolean> {
    const model = this.getModelForTable(table);
    
    await this.prisma[model].update({
      where: { id: where.id },
      data
    });
    
    return true;
  }

  async delete(table: string, where: any): Promise<boolean> {
    const model = this.getModelForTable(table);
    
    await this.prisma[model].delete({
      where: { id: where.id }
    });
    
    return true;
  }

  // Helper methods
  private getModelForTable(table: string): string {
    // Map table names to Prisma model names
    const tableToModelMap: Record<string, string> = {
      'counseling_assessments': 'counselingAssessment',
      'students': 'student',
      'mentors': 'mentor',
      'counselors': 'counselor',
      'users': 'user',
      'credentials': 'credential',
      'valid_emails': 'validEmail',
      'upload_logs': 'uploadLog',
      'admin_portal_data': 'adminPortalData',
      'mentor_portal_data': 'mentorPortalData',
      'personality_questions': 'personalityQuestion',
      'personality_responses': 'personalityResponse',
      'personality_results': 'personalityResult',
      'profiles': 'profile'
    };
    
    return tableToModelMap[table] || table;
  }

  private parseOrderBy(orderBy: string): any {
    if (orderBy.includes('DESC')) {
      const field = orderBy.replace(' DESC', '');
      return { [field]: 'desc' };
    } else {
      const field = orderBy.replace(' ASC', '');
      return { [field]: 'asc' };
    }
  }

  // Specific table methods
  async getStudents(): Promise<any[]> {
    return this.prisma.student.findMany({
      orderBy: { created_at: 'desc' }
    });
  }

  async insertStudents(students: any[]): Promise<{ error?: any }> {
    try {
      await this.prisma.$transaction(
        students.map(student => 
          this.prisma.student.create({ data: student })
        )
      );
      return { error: null };
    } catch (error) {
      return { error };
    }
  }

  async insertMentors(mentors: any[]): Promise<{ error?: any }> {
    try {
      await this.prisma.$transaction(
        mentors.map(mentor => 
          this.prisma.mentor.create({ data: mentor })
        )
      );
      return { error: null };
    } catch (error) {
      return { error };
    }
  }

  async getMentors(): Promise<any[]> {
    return this.prisma.mentor.findMany({
      orderBy: { created_at: 'desc' }
    });
  }

  async getCounselingAssessments(): Promise<any[]> {
    return this.prisma.counselingAssessment.findMany({
      orderBy: { created_at: 'desc' }
    });
  }

  async getPersonalityResults(): Promise<any[]> {
    return this.prisma.personalityResult.findMany({
      orderBy: { created_at: 'desc' }
    });
  }

  async getAdminPortalData(): Promise<any[]> {
    return this.prisma.adminPortalData.findMany({
      orderBy: { created_at: 'desc' }
    });
  }

  async getMentorPortalData(): Promise<any[]> {
    return this.prisma.mentorPortalData.findMany({
      orderBy: { created_at: 'desc' }
    });
  }

  async getCredentials(): Promise<any[]> {
    return this.prisma.credential.findMany({
      orderBy: { created_at: 'desc' }
    });
  }

  async insertCredentials(credentials: any[]): Promise<{ error?: any }> {
    try {
      await this.prisma.$transaction(
        credentials.map(credential => 
          this.prisma.credential.create({ data: credential })
        )
      );
      return { error: null };
    } catch (error) {
      return { error };
    }
  }

  async getValidEmails(): Promise<any[]> {
    return this.prisma.validEmail.findMany({
      orderBy: { created_at: 'desc' }
    });
  }

  async getUploadLogs(): Promise<any[]> {
    return this.prisma.uploadLog.findMany({
      orderBy: { created_at: 'desc' }
    });
  }

  async getPersonalityQuestions(): Promise<any[]> {
    return this.prisma.personalityQuestion.findMany({
      orderBy: { question_order: 'asc' }
    });
  }

  async getPersonalityResponses(testSessionId: string): Promise<any[]> {
    return this.prisma.personalityResponse.findMany({
      where: { test_session_id: testSessionId }
    });
  }

  // Authentication methods
  async authenticateUser(email: string, password: string, role: string): Promise<any> {
    const user = await this.prisma.credential.findFirst({
      where: { gmail: email, role }
    });
    
    if (!user) {
      return { success: false, error: 'Invalid credentials' };
    }
    
    if (user.password === password) { // In production, use proper password hashing
      return {
        success: true,
        requiresPasswordChange: !user.password_changed,
        user: {
          id: user.id,
          gmail: user.gmail,
          role: user.role
        }
      };
    }
    
    return { success: false, error: 'Invalid password' };
  }

  async changeUserPassword(userId: string, currentPassword: string, newPassword: string): Promise<any> {
    const user = await this.prisma.credential.findUnique({
      where: { id: userId }
    });
    
    if (!user) {
      return { success: false, error: 'User not found' };
    }
    
    if (user.password !== currentPassword) {
      return { success: false, error: 'Current password is incorrect' };
    }
    
    await this.prisma.credential.update({
      where: { id: userId },
      data: { 
        password: newPassword, 
        password_changed: true 
      }
    });
    
    return { success: true };
  }

  // Database export/import
  async exportDatabase(): Promise<any> {
    const exportData = {
      counseling_assessments: await this.prisma.counselingAssessment.findMany(),
      students: await this.prisma.student.findMany(),
      mentors: await this.prisma.mentor.findMany(),
      counselors: await this.prisma.counselor.findMany(),
      users: await this.prisma.user.findMany(),
      credentials: await this.prisma.credential.findMany(),
      valid_emails: await this.prisma.validEmail.findMany(),
      upload_logs: await this.prisma.uploadLog.findMany(),
      admin_portal_data: await this.prisma.adminPortalData.findMany(),
      mentor_portal_data: await this.prisma.mentorPortalData.findMany(),
      personality_questions: await this.prisma.personalityQuestion.findMany(),
      personality_responses: await this.prisma.personalityResponse.findMany(),
      personality_results: await this.prisma.personalityResult.findMany(),
      profiles: await this.prisma.profile.findMany()
    };

    return exportData;
  }

  // Close connection when app shuts down
  async disconnect(): Promise<void> {
    await this.prisma.$disconnect();
  }
}

// Create singleton instance
const prismaService = new PrismaService();

export default prismaService;