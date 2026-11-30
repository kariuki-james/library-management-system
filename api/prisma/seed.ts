import { Genre, PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

const BCRYPT_SALT_ROUNDS = 10;

async function main() {
  const genreNames = [
    'Kenyan Classics',
    'African Literature',
    'Kenyan Set Books',
    'Popular Fiction',
    'Non-Fiction',
  ];

  const genres: Genre[] = [];
  for (const name of genreNames) {
    genres.push(
      await prisma.genre.upsert({
        where: { name },
        update: {},
        create: { name },
      }),
    );
  }

  const genreId = (name: string) =>
    genres.find((genre) => genre.name === name)!.id;

  const books = [
    {
      title: 'The River and the Source',
      author: 'Margaret Ogola',
      genreId: genreId('Kenyan Classics'),
    },
    {
      title: 'Coming to Birth',
      author: 'Marjorie Oludhe Macgoye',
      genreId: genreId('Kenyan Classics'),
    },
    {
      title: 'The River Between',
      author: "Ngũgĩ wa Thiong'o",
      genreId: genreId('Kenyan Classics'),
    },
    {
      title: 'Weep Not, Child',
      author: "Ngũgĩ wa Thiong'o",
      genreId: genreId('Kenyan Classics'),
    },
    {
      title: 'Petals of Blood',
      author: "Ngũgĩ wa Thiong'o",
      genreId: genreId('Kenyan Classics'),
    },

    {
      title: 'Things Fall Apart',
      author: 'Chinua Achebe',
      genreId: genreId('African Literature'),
    },
    {
      title: 'The Concubine',
      author: 'Elechi Amadi',
      genreId: genreId('African Literature'),
    },
    {
      title: 'Half of a Yellow Sun',
      author: 'Chimamanda Ngozi Adichie',
      genreId: genreId('African Literature'),
    },
    {
      title: 'Purple Hibiscus',
      author: 'Chimamanda Ngozi Adichie',
      genreId: genreId('African Literature'),
    },
    {
      title: 'Americanah',
      author: 'Chimamanda Ngozi Adichie',
      genreId: genreId('African Literature'),
    },

    {
      title: 'Betrayal in the City',
      author: 'Francis Imbuga',
      genreId: genreId('Kenyan Set Books'),
    },
    {
      title: 'The Caucasian Chalk Circle',
      author: 'Bertolt Brecht',
      genreId: genreId('Kenyan Set Books'),
    },
    {
      title: 'Kigogo',
      author: 'Pauline Kea',
      genreId: genreId('Kenyan Set Books'),
    },
    {
      title: 'Chozi la Heri',
      author: 'Assumpta Matei',
      genreId: genreId('Kenyan Set Books'),
    },

    {
      title: 'The Da Vinci Code',
      author: 'Dan Brown',
      genreId: genreId('Popular Fiction'),
    },
    {
      title: "Harry Potter and the Philosopher's Stone",
      author: 'J.K. Rowling',
      genreId: genreId('Popular Fiction'),
    },
    {
      title: 'The Alchemist',
      author: 'Paulo Coelho',
      genreId: genreId('Popular Fiction'),
    },

    {
      title: 'Sapiens',
      author: 'Yuval Noah Harari',
      genreId: genreId('Non-Fiction'),
    },
    {
      title: 'Dreams from My Father',
      author: 'Barack Obama',
      genreId: genreId('Non-Fiction'),
    },
    {
      title: 'Unbowed',
      author: 'Wangari Maathai',
      genreId: genreId('Non-Fiction'),
    },
  ];

  for (const book of books) {
    const existing = await prisma.book.findFirst({
      where: { title: book.title, author: book.author },
    });

    if (!existing) {
      await prisma.book.create({ data: book });
    }
  }

  const [librarianPassword, patronPassword] = await Promise.all([
    bcrypt.hash('Librarian123!', BCRYPT_SALT_ROUNDS),
    bcrypt.hash('Patron123!', BCRYPT_SALT_ROUNDS),
  ]);

  await prisma.user.upsert({
    where: { email: 'librarian@library.test' },
    update: {
      password: librarianPassword,
      name: 'Librarian',
      role: 'LIBRARIAN',
    },
    create: {
      email: 'librarian@library.test',
      password: librarianPassword,
      name: 'Librarian',
      role: 'LIBRARIAN',
    },
  });

  await prisma.user.upsert({
    where: { email: 'patron@library.test' },
    update: { password: patronPassword, name: 'Patron', role: 'PATRON' },
    create: {
      email: 'patron@library.test',
      password: patronPassword,
      name: 'Patron',
      role: 'PATRON',
    },
  });

  const spaces = [
    {
      name: 'Quiet study room',
      capacity: 4,
      location: 'First floor',
      description: 'A silent room for individual study.',
    },
    {
      name: 'Group study room',
      capacity: 8,
      location: 'First floor',
      description: 'A bookable room for group projects and discussions.',
    },
    {
      name: 'Computer lab',
      capacity: 12,
      location: 'Second floor',
      description: 'Workstations with internet access and printing.',
    },
    {
      name: 'Seminar room',
      capacity: 20,
      location: 'Second floor',
      description: 'A presentation space for workshops and classes.',
    },
    {
      name: 'Reading room',
      capacity: 16,
      location: 'Ground floor',
      description: 'A quiet reading area next to the main collection.',
    },
  ];

  for (const space of spaces) {
    await prisma.space.upsert({
      where: { name: space.name },
      update: {
        capacity: space.capacity,
        location: space.location,
        description: space.description,
      },
      create: space,
    });
  }

  console.log(
    'Seed completed: 5 genres, 20 books, 5 spaces, 1 librarian and 1 patron inserted.',
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
