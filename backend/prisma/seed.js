import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // 1. Clean existing database records
  await prisma.auditLog.deleteMany({});
  await prisma.rating.deleteMany({});
  await prisma.aIPrediction.deleteMany({});
  await prisma.statusHistory.deleteMany({});
  await prisma.notification.deleteMany({});
  await prisma.complaint.deleteMany({});
  await prisma.user.deleteMany({});
  await prisma.department.deleteMany({});
  await prisma.ward.deleteMany({});

  console.log('Cleared existing records.');

  // 2. Create Wards
  const wardsData = [
    { name: 'Ward 1 - Adyar', code: 'WARD01' },
    { name: 'Ward 2 - Anna Nagar', code: 'WARD02' },
    { name: 'Ward 3 - T. Nagar', code: 'WARD03' },
    { name: 'Ward 4 - Mylapore', code: 'WARD04' },
    { name: 'Ward 5 - Velachery', code: 'WARD05' },
    { name: 'Ward 6 - Nungambakkam', code: 'WARD06' },
    { name: 'Ward 7 - Tambaram', code: 'WARD07' },
    { name: 'Ward 8 - Royapettah', code: 'WARD08' },
    { name: 'Ward 9 - Saidapet', code: 'WARD09' },
    { name: 'Ward 10 - Chromepet', code: 'WARD10' }
  ];

  const wards = [];
  for (const w of wardsData) {
    const ward = await prisma.ward.create({ data: w });
    wards.push(ward);
  }
  console.log(`Created ${wards.length} wards.`);

  // 3. Create Departments
  const deptsData = [
    { name: 'Roads Department', code: 'ROADS' },
    { name: 'Electricity Department', code: 'ELECTRICITY' },
    { name: 'Water Department', code: 'WATER' },
    { name: 'Drainage Department', code: 'DRAINAGE' },
    { name: 'Waste Management', code: 'WASTE' },
    { name: 'Parks Department', code: 'PARKS' },
    { name: 'Health & Sanitation', code: 'HEALTH' },
    { name: 'Traffic Department', code: 'TRAFFIC' },
    { name: 'Emergency Responders', code: 'EMERGENCY' }
  ];

  const departments = {};
  for (const d of deptsData) {
    const dept = await prisma.department.create({ data: d });
    departments[d.code] = dept;
  }
  console.log('Created departments.');

  // 4. Encrypt default password
  const salt = await bcrypt.genSalt(10);
  const adminPassword = await bcrypt.hash('Admin@123', salt);
  const officerPassword = await bcrypt.hash('Officer@123', salt);
  const responderPassword = await bcrypt.hash('Responder@123', salt);
  const citizenPassword = await bcrypt.hash('Citizen@123', salt);

  // 5. Create Users
  // Super Admin
  const admin = await prisma.user.create({
    data: {
      email: 'admin@smartcity.gov',
      password: adminPassword,
      name: 'Super Administrator',
      phone: '9876543210',
      role: 'ADMIN',
      city: 'Chennai',
      state: 'Tamil Nadu',
      pinCode: '600001'
    }
  });

  // Officers
  const officer1 = await prisma.user.create({
    data: {
      email: 'officer.kumar@smartcity.gov',
      password: officerPassword,
      name: 'Officer Kumar',
      phone: '9876543211',
      role: 'OFFICER',
      wardId: wards[0].id,
      city: 'Chennai',
      state: 'Tamil Nadu',
      pinCode: '600020'
    }
  });

  const officer2 = await prisma.user.create({
    data: {
      email: 'officer.priya@smartcity.gov',
      password: officerPassword,
      name: 'Officer Priya',
      phone: '9876543212',
      role: 'OFFICER',
      wardId: wards[1].id,
      city: 'Chennai',
      state: 'Tamil Nadu',
      pinCode: '600040'
    }
  });

  // Responders
  const responderRoads = await prisma.user.create({
    data: {
      email: 'roads.responder@smartcity.gov',
      password: responderPassword,
      name: 'Roads Dept Responder',
      phone: '9876543213',
      role: 'RESPONDER',
      departmentId: departments['ROADS'].id,
      city: 'Chennai',
      state: 'Tamil Nadu'
    }
  });

  const responderWater = await prisma.user.create({
    data: {
      email: 'water.responder@smartcity.gov',
      password: responderPassword,
      name: 'Water Dept Responder',
      phone: '9876543214',
      role: 'RESPONDER',
      departmentId: departments['WATER'].id,
      city: 'Chennai',
      state: 'Tamil Nadu'
    }
  });

  const responderPower = await prisma.user.create({
    data: {
      email: 'power.responder@smartcity.gov',
      password: responderPassword,
      name: 'Electricity Dept Responder',
      phone: '9876543215',
      role: 'RESPONDER',
      departmentId: departments['ELECTRICITY'].id,
      city: 'Chennai',
      state: 'Tamil Nadu'
    }
  });

  const responderWaste = await prisma.user.create({
    data: {
      email: 'waste.responder@smartcity.gov',
      password: responderPassword,
      name: 'Waste Dept Responder',
      phone: '9876543216',
      role: 'RESPONDER',
      departmentId: departments['WASTE'].id,
      city: 'Chennai',
      state: 'Tamil Nadu'
    }
  });

  // Citizen
  const citizen = await prisma.user.create({
    data: {
      email: 'citizen.ganesh@gmail.com',
      password: citizenPassword,
      name: 'Ganesh Ram',
      phone: '9876543217',
      role: 'CITIZEN',
      address: '12, Gandhi Street, Adyar',
      city: 'Chennai',
      state: 'Tamil Nadu',
      pinCode: '600020',
      wardId: wards[0].id
    }
  });

  console.log('Created Users.');

  // 6. Create initial sample complaints
  const mockComplaints = [
    {
      id: 'SCM-2026-000101',
      title: 'Massive Pothole on Gandhi Road',
      description: 'There is a huge pothole near the public school. It has caused three bike accidents in the past week. Please repair it immediately as school is reopening soon.',
      category: 'Road Damage',
      status: 'SUBMITTED',
      latitude: 13.0063,
      longitude: 80.2574,
      wardId: wards[0].id,
      landmark: 'Near Gandhi School',
      images: ['https://res.cloudinary.com/demo/image/upload/v1312461204/sample.jpg'],
      isEmergency: true,
      citizenId: citizen.id,
      contactMethod: 'EMAIL'
    },
    {
      id: 'SCM-2026-000102',
      title: 'Water Leakage from Main Line',
      description: 'Clean drinking water is bursting out of the pipe under the pavement. Thousands of liters of water are getting wasted since this morning.',
      category: 'Water Leakage',
      status: 'ASSIGNED',
      latitude: 13.0827,
      longitude: 80.2707,
      wardId: wards[1].id,
      landmark: 'Opposite Anna Nagar Metro',
      images: ['https://res.cloudinary.com/demo/image/upload/v1312461204/sample.jpg'],
      isEmergency: false,
      citizenId: citizen.id,
      assignedDeptId: departments['WATER'].id,
      contactMethod: 'IN_APP'
    },
    {
      id: 'SCM-2026-000103',
      title: 'Garbage accumulation for 5 days',
      description: 'The garbage collection container has been overflowing for the last five days. There is a terrible smell and stray dogs are spreading it all over the main road.',
      category: 'Garbage',
      status: 'RESOLVED',
      latitude: 13.0405,
      longitude: 80.2337,
      wardId: wards[2].id,
      landmark: 'Next to T-Nagar Park',
      images: ['https://res.cloudinary.com/demo/image/upload/v1312461204/sample.jpg'],
      isEmergency: false,
      citizenId: citizen.id,
      assignedDeptId: departments['WASTE'].id,
      beforeImage: 'https://res.cloudinary.com/demo/image/upload/v1312461204/sample.jpg',
      afterImage: 'https://res.cloudinary.com/demo/image/upload/v1312461204/sample.jpg',
      workReport: 'Garbage cleared completely and bin disinfected.',
      contactMethod: 'EMAIL'
    }
  ];

  for (const c of mockComplaints) {
    const complaint = await prisma.complaint.create({ data: c });
    
    // Create matching AI predictions
    let severity = 'MEDIUM';
    let priorityScore = 50;
    let suggestedDeptId = departments['ROADS'].id;
    let reason = 'Standard complaint classification.';

    if (c.category === 'Road Damage') {
      severity = 'CRITICAL';
      priorityScore = 95;
      suggestedDeptId = departments['ROADS'].id;
      reason = 'Located near school, high safety risk, reports of multiple accidents.';
    } else if (c.category === 'Water Leakage') {
      severity = 'HIGH';
      priorityScore = 75;
      suggestedDeptId = departments['WATER'].id;
      reason = 'Major public water line breach, significant resource waste.';
    } else if (c.category === 'Garbage') {
      severity = 'MEDIUM';
      priorityScore = 45;
      suggestedDeptId = departments['WASTE'].id;
      reason = 'Garbage overflow, minor public health risk.';
    }

    await prisma.aIPrediction.create({
      data: {
        complaintId: complaint.id,
        severity,
        priorityScore,
        suggestedDeptId,
        fraudRisk: 'LOW',
        duplicateDetected: false,
        confidence: 0.92,
        analysisReason: reason
      }
    });

    // Create status histories
    await prisma.statusHistory.create({
      data: {
        complaintId: complaint.id,
        status: 'SUBMITTED',
        remark: 'Complaint registered by citizen.'
      }
    });

    if (c.status === 'ASSIGNED' || c.status === 'RESOLVED') {
      await prisma.statusHistory.create({
        data: {
          complaintId: complaint.id,
          status: 'AI_ANALYZED',
          remark: `AI analysis complete: severity ${severity}, priority ${priorityScore}`
        }
      });
      await prisma.statusHistory.create({
        data: {
          complaintId: complaint.id,
          status: 'OFFICER_REVIEWED',
          remark: 'Officer approved AI classification.',
          actorId: officer1.id
        }
      });
      await prisma.statusHistory.create({
        data: {
          complaintId: complaint.id,
          status: 'ASSIGNED',
          remark: `Assigned to department by officer.`,
          actorId: officer1.id
        }
      });
    }

    if (c.status === 'RESOLVED') {
      await prisma.statusHistory.create({
        data: {
          complaintId: complaint.id,
          status: 'ACCEPTED',
          remark: 'Department accepted work order.'
        }
      });
      await prisma.statusHistory.create({
        data: {
          complaintId: complaint.id,
          status: 'ON_PROGRESS',
          remark: 'Work is currently in progress.'
        }
      });
      await prisma.statusHistory.create({
        data: {
          complaintId: complaint.id,
          status: 'PENDING_APPROVAL',
          remark: 'Work completed by responder, pending citizen confirmation.'
        }
      });
      await prisma.statusHistory.create({
        data: {
          complaintId: complaint.id,
          status: 'RESOLVED',
          remark: 'Citizen confirmed resolution.'
        }
      });

      // Add feedback rating
      await prisma.rating.create({
        data: {
          complaintId: complaint.id,
          score: 5,
          comment: 'Quick and clean resolution. Thank you!'
        }
      });
    }
  }

  console.log('Seeded sample complaints and AI predictions.');
  console.log('Seeding complete! Admin: admin@smartcity.gov, Officer: officer.kumar@smartcity.gov, Responder: roads.responder@smartcity.gov, Citizen: citizen.ganesh@gmail.com. Password is Admin@123 or Officer@123, Responder@123, Citizen@123 respectively.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
