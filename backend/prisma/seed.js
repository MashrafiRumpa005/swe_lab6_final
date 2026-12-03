import { PrismaClient } from '@prisma/client';
import crypto from 'crypto';

const prisma = new PrismaClient();

function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

async function main() {
  console.log('Seeding database...');

  // Delete all existing data to prevent duplicates
  await prisma.lostFoundClaim.deleteMany({});
  await prisma.lostFoundItem.deleteMany({});
  await prisma.issue.deleteMany({});
  await prisma.notice.deleteMany({});
  await prisma.user.deleteMany({});

  // 1. Create Users
  const student = await prisma.user.create({
    data: {
      full_name: 'Mashrafi Rumpa',
      email: 'student@ruet.ac.bd',
      password_hash: hashPassword('student123'),
      department: 'CSE',
      roll: '2203109',
      session: '2021-2022',
      hall_name: 'Suhrawardy Hall',
      gender: 'Male',
      phone: '01712345678',
      profile_image: 'https://api.dicebear.com/7.x/adventurer/svg?seed=Mashrafi',
    },
  });

  const claimStudent = await prisma.user.create({
    data: {
      full_name: 'Nusrat Jahan',
      email: 'nusrat.jahan@ruet.ac.bd',
      password_hash: hashPassword('student123'),
      department: 'EEE',
      roll: '2104038',
      session: '2020-2021',
      hall_name: 'Deshratna Sheikh Hasina Hall',
      gender: 'Female',
      phone: '01812345678',
      profile_image: 'https://api.dicebear.com/7.x/adventurer/svg?seed=Nusrat',
    },
  });

  console.log('Users created successfully!');

  // 2. Create Issues
  const issuesData = [
    {
      title: 'Broken fan in Lab 302',
      category: 'Electrical',
      location: 'Lab 302',
      description: 'The ceiling fan in Lab 302 is not working since yesterday morning. The room gets very hot during afternoon sessions. Please fix it as soon as possible.',
      status: 'Pending',
      privacy: 'Public',
      likes: 12,
      dislikes: 1,
      authorId: student.id,
    },
    {
      title: 'No cold water in Hostel C',
      category: 'Technical',
      location: 'Hostel Block C',
      description: 'Water supply in Hostel Block C has been irregular for 3 days. Cold water is not available in the morning, causing significant inconvenience to students.',
      status: 'In Progress',
      privacy: 'Public',
      likes: 27,
      dislikes: 0,
      authorId: student.id,
    },
    {
      title: 'Library Wi-Fi upgrade needed',
      category: 'IT',
      location: 'Library',
      description: 'The Wi-Fi in the main library reading room is extremely slow, making it impossible to submit assignments or attend online classes. Speed drops below 1 Mbps.',
      status: 'Resolved',
      privacy: 'Public',
      likes: 45,
      dislikes: 2,
      authorId: student.id,
    },
    {
      title: 'Short circuit near Hostel D switchboard',
      category: 'Electrical',
      location: 'Hostel Block D, 2nd floor',
      description: 'Sparks were seen coming from the main switchboard on the 2nd floor corridor of Hostel D. This is extremely hazardous and needs urgent inspection.',
      status: 'Pending',
      privacy: 'Private',
      likes: 0,
      dislikes: 0,
      authorId: student.id,
    },
  ];

  for (const issue of issuesData) {
    await prisma.issue.create({ data: issue });
  }
  console.log('Issues seeded.');

  // 3. Create Notices
  const noticesData = [
    {
      title: 'Scheduled maintenance April 15',
      content: 'Electrical grid in blocks A–C will be offline from 9AM–1PM. Please plan your laboratory and computer usage accordingly.',
      type: 'Update',
      category: 'Public',
      author: 'Campus Office',
    },
    {
      title: 'Library Wi-Fi upgrade complete',
      content: 'Library Wi-Fi speed increased to 500 Mbps as of today. Students can now connect directly and experience high-speed access to digital libraries.',
      type: 'Announcement',
      category: 'Public',
      author: 'Maintenance Team',
    },
    {
      title: 'Security policy update: Gate times',
      content: 'Starting next Monday, the main campus entrance gates will close at 10 PM. Students requiring late entry must present a written permit from their department head.',
      type: 'Feature',
      category: 'Private',
      author: 'Security Office',
    },
  ];

  for (const notice of noticesData) {
    await prisma.notice.create({ data: notice });
  }
  console.log('Notices seeded.');

  // 4. Create Lost & Found posts
  const lostFoundItems = [
    {
      type: 'Lost',
      title: 'Lost wallet near cafeteria',
      description: 'Black leather wallet with student ID, two ATM cards, and a small cafeteria token inside.',
      category: 'Wallet / Money',
      location: 'Central cafeteria',
      contactOption: 'In-app claim',
      status: 'Approved',
      resolution: 'Open',
      authorId: student.id,
    },
    {
      type: 'Found',
      title: 'Found calculator in CSE lab',
      description: 'Scientific calculator found after the afternoon lab. Owner can identify the model and marks on the back.',
      category: 'Electronics',
      location: 'CSE Lab 2',
      contactOption: 'Department office',
      contactDetail: 'CSE office desk',
      status: 'Approved',
      resolution: 'Open',
      authorId: student.id,
    },
    {
      type: 'Found',
      title: 'Found keys beside library stairs',
      description: 'A small ring with two keys and a blue plastic tag was handed to the library desk.',
      category: 'Keys',
      location: 'Central library',
      contactOption: 'Department office',
      contactDetail: 'Library circulation desk',
      status: 'Approved',
      resolution: 'Returned',
      authorId: claimStudent.id,
    },
    {
      type: 'Lost',
      title: 'Lost student ID card',
      description: 'RUET student ID card lost between Shaheed Minar and academic building.',
      category: 'ID Card',
      location: 'Shaheed Minar walkway',
      contactOption: 'Phone',
      contactDetail: '01712345678',
      status: 'Pending',
      resolution: 'Open',
      authorId: student.id,
    },
    {
      type: 'Lost',
      title: 'Lost wireless earbuds case',
      description: 'White earbuds charging case reported without enough identifying information.',
      category: 'Electronics',
      location: 'Unknown',
      contactOption: 'In-app claim',
      status: 'Rejected',
      resolution: 'Open',
      authorId: claimStudent.id,
    },
  ];

  const createdLostFoundItems = [];
  for (const item of lostFoundItems) {
    createdLostFoundItems.push(await prisma.lostFoundItem.create({ data: item }));
  }

  await prisma.lostFoundClaim.create({
    data: {
      itemId: createdLostFoundItems[1].id,
      requesterId: claimStudent.id,
      message: 'This calculator should have a small RUET sticker near the display and my roll written under the cover.',
      status: 'Pending',
    },
  });

  console.log('Lost & Found posts seeded.');

  console.log('Database seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
