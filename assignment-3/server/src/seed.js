import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { connectDb, disconnectDb } from './config/db.js';
import { User } from './models/User.js';
import { Campaign } from './models/Campaign.js';
import { Registration } from './models/Registration.js';

/**
 * Seeds MongoDB with demo users (admin, 2 organizers, 1 donor),
 * the 8 core BloodLink campaigns, and initial donor registrations.
 */
export async function seedDatabase({ reset = false } = {}) {
  if (reset) {
    await Promise.all([
      Registration.deleteMany({}),
      Campaign.deleteMany({}),
      User.deleteMany({}),
    ]);
  } else {
    const existingCount = await Campaign.countDocuments();
    if (existingCount > 0) {
      return { seeded: false, message: 'Database already contains campaigns.' };
    }
  }

  const [adminHash, orgHash, partnerHash, donorHash] = await Promise.all([
    bcrypt.hash('Admin123!', 10),
    bcrypt.hash('Organizer123!', 10),
    bcrypt.hash('Partner123!', 10),
    bcrypt.hash('Donor123!', 10),
  ]);

  const [adminUser, primaryOrg, partnerOrg, donorUser] = await User.create([
    {
      name: 'System Administrator',
      email: 'admin@bloodlink.pk',
      passwordHash: adminHash,
      role: 'admin',
      phone: '051-1110000',
    },
    {
      name: 'Huzaifa Sohail (Lead Organizer)',
      email: 'organizer@bloodlink.pk',
      passwordHash: orgHash,
      role: 'organizer',
      phone: '0317-5941654',
    },
    {
      name: 'PIMS Partner Coordinator',
      email: 'partner@bloodlink.pk',
      passwordHash: partnerHash,
      role: 'organizer',
      phone: '051-9261170',
    },
    {
      name: 'Ayesha Khan (Registered Donor)',
      email: 'donor@bloodlink.pk',
      passwordHash: donorHash,
      role: 'donor',
      bloodGroup: 'O+',
      phone: '0300-5551234',
    },
  ]);

  const campaigns = await Campaign.create([
    {
      code: 'CAM-001',
      ownerId: primaryOrg._id,
      title: 'Rawalpindi Blood Drive 2026',
      organizer: 'Red Crescent Society',
      location: 'Red Crescent Hospital, Rawalpindi',
      date: '2026-12-25',
      startTime: '09:00',
      endTime: '14:00',
      requiredBloodGroups: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
      capacity: 50,
      registeredCount: 32,
      description:
        'A large-scale blood donation drive organized by the Red Crescent Society at their Rawalpindi headquarters. All blood groups are welcome. Free health screening for every donor.',
      contact: '051-9290231',
    },
    {
      code: 'CAM-002',
      ownerId: primaryOrg._id,
      title: 'NUST Campus Donation Day',
      organizer: 'NUST Community Service Club',
      location: 'NUST Health Center, Islamabad',
      date: '2026-12-28',
      startTime: '10:00',
      endTime: '16:00',
      requiredBloodGroups: ['O+', 'O-', 'A+', 'B+'],
      capacity: 40,
      registeredCount: 40,
      description:
        'Annual blood donation event hosted by the NUST Community Service Club in collaboration with Pakistan Red Crescent. Open to students, faculty, and nearby residents.',
      contact: 'nust.donate@email.com',
    },
    {
      code: 'CAM-003',
      ownerId: primaryOrg._id,
      title: 'Lahore General Hospital Campaign',
      organizer: 'Lahore General Hospital Blood Bank',
      location: 'Lahore General Hospital',
      date: '2026-12-29',
      startTime: '08:00',
      endTime: '13:00',
      requiredBloodGroups: ['A+', 'A-', 'B+', 'B-', 'O+'],
      capacity: 60,
      registeredCount: 15,
      description:
        'Lahore General Hospital urgently needs blood donations to replenish its blood bank reserves before winter. Refreshments and certificates provided to all donors.',
      contact: '042-9211135',
    },
    {
      code: 'CAM-004',
      ownerId: primaryOrg._id,
      title: 'Islamabad Community Blood Camp',
      organizer: 'Islamabad Blood Donors Society',
      location: 'F-8 Community Center, Islamabad',
      date: '2026-12-30',
      startTime: '09:00',
      endTime: '15:00',
      requiredBloodGroups: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
      capacity: 80,
      registeredCount: 12,
      description:
        'A community-led blood donation camp in the heart of Islamabad. Walk-ins are welcome. Organized in partnership with PIMS Hospital and the Islamabad Blood Donors Society.',
      contact: '0300-1112233',
    },
    {
      code: 'CAM-005',
      ownerId: primaryOrg._id,
      title: 'Karachi Medical Drive',
      organizer: 'Aga Khan University Hospital',
      location: 'Aga Khan University Hospital, Karachi',
      date: '2026-10-15',
      startTime: '10:00',
      endTime: '14:00',
      requiredBloodGroups: ['O-', 'A-', 'B-'],
      capacity: 30,
      registeredCount: 30,
      description:
        'Specialized rare blood group drive at Aga Khan University Hospital targeting Rh-negative donors to support critical surgical patients.',
      contact: '021-34864000',
    },
    {
      code: 'CAM-006',
      ownerId: primaryOrg._id,
      title: 'SEECS Winter Blood Appeal',
      organizer: 'SEECS Student Welfare Society',
      location: 'SEECS Atrium, NUST Islamabad',
      date: '2027-01-05',
      startTime: '09:30',
      endTime: '15:30',
      requiredBloodGroups: ['O+', 'O-', 'A+', 'AB+'],
      capacity: 45,
      registeredCount: 18,
      description:
        'Student-led emergency blood appeal at SEECS NUST to support thalassemia patients in Rawalpindi and Islamabad.',
      contact: 'welfare.seecs@nust.edu.pk',
    },
    {
      code: 'CAM-007',
      ownerId: partnerOrg._id,
      title: 'PIMS Thalassemia Support Drive',
      organizer: 'PIMS Blood Transfusion Center',
      location: 'PIMS Hospital, G-8/3 Islamabad',
      date: '2027-01-10',
      startTime: '08:30',
      endTime: '14:30',
      requiredBloodGroups: ['A+', 'B+', 'O+', 'O-'],
      capacity: 70,
      registeredCount: 24,
      description:
        'Monthly thalassemia support blood drive at PIMS Hospital. Dedicated donor lounge and rapid hemoglobin screening available.',
      contact: '051-9261170',
    },
    {
      code: 'CAM-008',
      ownerId: partnerOrg._id,
      title: 'Shaukat Khanum Peshawar Camp',
      organizer: 'SKMCH Donor Outreach',
      location: 'Hayatabad Medical Complex, Peshawar',
      date: '2027-01-14',
      startTime: '09:00',
      endTime: '16:00',
      requiredBloodGroups: ['A-', 'B-', 'AB-', 'O-'],
      capacity: 35,
      registeredCount: 9,
      description:
        'Critical Rh-negative donor outreach camp supporting oncology patients at Shaukat Khanum Peshawar.',
      contact: '091-5885000',
    },
  ]);

  // Seed sample donor registrations (including 2 for donorUser)
  await Registration.create([
    {
      code: 'REG-001',
      campaignId: campaigns[0]._id,
      userId: donorUser._id,
      donorName: donorUser.name,
      donorEmail: donorUser.email,
      donorPhone: donorUser.phone,
      bloodGroup: 'O+',
      status: 'Confirmed',
    },
    {
      code: 'REG-002',
      campaignId: campaigns[2]._id,
      userId: donorUser._id,
      donorName: donorUser.name,
      donorEmail: donorUser.email,
      donorPhone: donorUser.phone,
      bloodGroup: 'O+',
      status: 'Confirmed',
    },
    {
      code: 'REG-003',
      campaignId: campaigns[0]._id,
      donorName: 'Bilal Ahmed',
      donorEmail: 'bilal.ahmed@email.com',
      donorPhone: '0321-4455667',
      bloodGroup: 'A+',
      status: 'Confirmed',
    },
    {
      code: 'REG-004',
      campaignId: campaigns[6]._id,
      donorName: 'Sara Malik',
      donorEmail: 'sara.malik@email.com',
      donorPhone: '0333-8899001',
      bloodGroup: 'B+',
      status: 'Confirmed',
    },
  ]);

  return {
    seeded: true,
    users: 4,
    campaigns: campaigns.length,
    registrations: 4,
    accounts: {
      admin: adminUser.email,
      organizer: primaryOrg.email,
      partner: partnerOrg.email,
      donor: donorUser.email,
    },
  };
}

// Allow running directly via `npm run seed`
const isDirectRun =
  process.argv[1] &&
  import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop());

if (isDirectRun) {
  connectDb()
    .then(() => seedDatabase({ reset: true }))
    .then((result) => {
      console.log('[Seed] Complete:', result);
      return disconnectDb();
    })
    .catch((err) => {
      console.error('[Seed] Failed:', err);
      process.exit(1);
    });
}
