import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // Create admin user if it doesn't exist
  const adminExists = await prisma.credential.findFirst({
    where: { role: 'admin' }
  });
  
  if (!adminExists) {
    await prisma.credential.create({
      data: {
        gmail: 'admin@mindpathways.com',
        password: 'admin123', // This should be hashed in production
        role: 'admin',
        password_changed: false
      }
    });
    console.log('Created admin user');
  }

  // Create sample personality questions if they don't exist
  const questionsExist = await prisma.personalityQuestion.findFirst();
  
  if (!questionsExist) {
    const sampleQuestions = [
      { text: 'I am the life of the party', category: 'extraversion', order: 1, reverse: false },
      { text: 'I sympathize with others\' feelings', category: 'agreeableness', order: 2, reverse: false },
      { text: 'I get chores done right away', category: 'conscientiousness', order: 3, reverse: false },
      { text: 'I have frequent mood swings', category: 'neuroticism', order: 4, reverse: false },
      { text: 'I have a vivid imagination', category: 'openness', order: 5, reverse: false },
    ];

    for (const q of sampleQuestions) {
      await prisma.personalityQuestion.create({
        data: {
          question_text: q.text,
          trait_category: q.category,
          question_order: q.order,
          is_reverse_scored: q.reverse
        }
      });
    }
    console.log('Created sample personality questions');
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });