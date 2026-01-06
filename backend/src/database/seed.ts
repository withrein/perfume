import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import * as schema from './schema';
import * as dotenv from 'dotenv';

dotenv.config();

const sql = neon(process.env.DATABASE_URL!);
const db = drizzle(sql, { schema });

async function seed() {
  console.log('🌱 Seeding database...');

  // Create brands
  const [chanel] = await db
    .insert(schema.brands)
    .values({
      name: 'Chanel',
      slug: 'chanel',
      description: 'Luxury French fashion house',
      isActive: true,
    })
    .onConflictDoNothing()
    .returning();

  const [dior] = await db
    .insert(schema.brands)
    .values({
      name: 'Dior',
      slug: 'dior',
      description: 'French luxury goods company',
      isActive: true,
    })
    .onConflictDoNothing()
    .returning();

  const [tomford] = await db
    .insert(schema.brands)
    .values({
      name: 'Tom Ford',
      slug: 'tom-ford',
      description: 'American luxury fashion brand',
      isActive: true,
    })
    .onConflictDoNothing()
    .returning();

  console.log('✅ Brands created');

  // Get brand IDs (in case they already existed)
  const brands = await db.query.brands.findMany();
  const chanelId = brands.find((b) => b.slug === 'chanel')?.id || 1;
  const diorId = brands.find((b) => b.slug === 'dior')?.id || 2;
  const tomfordId = brands.find((b) => b.slug === 'tom-ford')?.id || 3;

  // Create categories
  await db
    .insert(schema.categories)
    .values([
      {
        name: "Women's Perfume",
        slug: 'womens-perfume',
        description: 'Fragrances for women',
        isActive: true,
      },
      {
        name: "Men's Cologne",
        slug: 'mens-cologne',
        description: 'Fragrances for men',
        isActive: true,
      },
      {
        name: 'Unisex',
        slug: 'unisex',
        description: 'Fragrances for everyone',
        isActive: true,
      },
    ])
    .onConflictDoNothing();

  console.log('✅ Categories created');

  // Get category IDs
  const categories = await db.query.categories.findMany();
  const womensId = categories.find((c) => c.slug === 'womens-perfume')?.id || 1;
  const mensId = categories.find((c) => c.slug === 'mens-cologne')?.id || 2;
  const unisexId = categories.find((c) => c.slug === 'unisex')?.id || 3;

  // Create products
  await db
    .insert(schema.products)
    .values([
      {
        name: 'Chanel No. 5',
        slug: 'chanel-no-5',
        description:
          'The iconic fragrance that has defined elegance for over a century. A floral-aldehyde composition with notes of ylang-ylang, rose, and jasmine.',
        shortDescription: 'Iconic feminine fragrance',
        brandId: chanelId,
        categoryId: womensId,
        price: '299000',
        compareAtPrice: '350000',
        stock: 50,
        size: '100',
        sizeUnit: 'ml',
        gender: 'female',
        isActive: true,
        isFeatured: true,
      },
      {
        name: 'Dior Sauvage',
        slug: 'dior-sauvage',
        description:
          'A bold and fresh fragrance inspired by wide-open spaces. Features notes of bergamot, pepper, and ambroxan.',
        shortDescription: 'Bold masculine scent',
        brandId: diorId,
        categoryId: mensId,
        price: '259000',
        compareAtPrice: '299000',
        stock: 75,
        size: '100',
        sizeUnit: 'ml',
        gender: 'male',
        isActive: true,
        isFeatured: true,
      },
      {
        name: 'Tom Ford Oud Wood',
        slug: 'tom-ford-oud-wood',
        description:
          'A composition of exotic oud wood, rosewood, and cardamom with smoky notes and amber undertones.',
        shortDescription: 'Luxurious oud fragrance',
        brandId: tomfordId,
        categoryId: unisexId,
        price: '450000',
        compareAtPrice: '520000',
        stock: 30,
        size: '50',
        sizeUnit: 'ml',
        gender: 'unisex',
        isActive: true,
        isFeatured: true,
      },
      {
        name: 'Chanel Coco Mademoiselle',
        slug: 'chanel-coco-mademoiselle',
        description:
          'A fresh oriental fragrance with orange, jasmine, rose, and patchouli notes.',
        shortDescription: 'Fresh oriental scent',
        brandId: chanelId,
        categoryId: womensId,
        price: '285000',
        stock: 60,
        size: '100',
        sizeUnit: 'ml',
        gender: 'female',
        isActive: true,
        isFeatured: false,
      },
      {
        name: 'Dior Homme Intense',
        slug: 'dior-homme-intense',
        description:
          'An intensified version of the original with iris, lavender, and leather notes.',
        shortDescription: 'Sophisticated masculine fragrance',
        brandId: diorId,
        categoryId: mensId,
        price: '275000',
        stock: 40,
        size: '100',
        sizeUnit: 'ml',
        gender: 'male',
        isActive: true,
        isFeatured: false,
      },
    ])
    .onConflictDoNothing();

  console.log('✅ Products created');
  console.log('🎉 Database seeded successfully!');
}

seed()
  .catch((error) => {
    console.error('❌ Seed failed:', error);
    process.exit(1);
  })
  .finally(() => {
    process.exit(0);
  });
