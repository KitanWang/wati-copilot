import bcrypt from 'bcryptjs';
import { prisma } from '../src/lib/prisma.js';
import { FlowExplainer } from '../src/services/flow-explainer.js';
import { FlowGenerator } from '../src/services/flow-generator.js';
import { FlowValidator } from '../src/services/flow-validator.js';

const email = 'demo@wati.io';
const intent = 'When a new contact messages us, ask if they are a buyer or seller, route buyers to sales and send sellers our help article.';
const passwordHash = await bcrypt.hash('Demo1234!', 12);
const user = await prisma.user.upsert({
  where: { email },
  update: {},
  create: { name: 'Wati Demo', email, passwordHash },
});

const existing = await prisma.automation.findFirst({ where: { ownerId: user.id, name: 'Buyer and seller routing' } });
if (!existing) {
  const generated = new FlowGenerator().generate(intent);
  const validation = new FlowValidator().validate(generated.flow);
  const explanation = new FlowExplainer().explain(generated.flow);
  await prisma.automation.create({
    data: {
      ownerId: user.id,
      name: generated.name,
      intent,
      flow: generated.flow as never,
      validation: validation as never,
      explanation,
    },
  });
}

await prisma.$disconnect();
console.log('Seeded demo@wati.io / Demo1234!');
