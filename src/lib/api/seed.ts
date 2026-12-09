import type {
  Booking,
  CapacityOverride,
  Customer,
  Job,
  Part,
  Settings,
  StaffUser,
  Vehicle,
} from '../data';
import { addDays, todayKey } from '../format';

function iso(hoursAgo: number): string {
  return new Date(Date.now() - hoursAgo * 36e5).toISOString();
}

function day(daysFromToday: number): string {
  return addDays(todayKey(), daysFromToday);
}

function uid(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
}

export interface SeedData {
  jobs: Job[];
  bookings: Booking[];
  parts: Part[];
  customers: Customer[];
  vehicles: Vehicle[];
  staff: StaffUser[];
  settings: Settings;
  overrides: CapacityOverride[];
}

const CUSTOMERS: Customer[] = [
  { id: 'cus-thabo', name: 'Thabo Mokoena', phone: '082 555 0143', email: 'thabo@example.co.za' },
  { id: 'cus-naledi', name: 'Naledi Dlamini', phone: '071 234 8890' },
  { id: 'cus-sipho', name: 'Sipho Nkosi', phone: '083 901 7723' },
  { id: 'cus-aisha', name: 'Aisha Patel', phone: '076 118 4402', email: 'aisha@example.co.za' },
  { id: 'cus-johan', name: 'Johan van der Merwe', phone: '082 447 1190' },
  { id: 'cus-lerato', name: 'Lerato Mahlangu', phone: '079 662 8841' },
];

const VEHICLES: Vehicle[] = [
  {
    id: 'veh-bc12',
    plate: 'BC 12 XY GP',
    make: 'Toyota',
    model: 'Hilux 2.4 GD-6',
    year: 2021,
    customerId: 'cus-thabo',
    vin: 'AHTFR22G100123456',
  },
  {
    id: 'veh-kt88',
    plate: 'KT 88 LM GP',
    make: 'Volkswagen',
    model: 'Polo Vivo 1.4',
    year: 2019,
    customerId: 'cus-naledi',
  },
  {
    id: 'veh-jm45',
    plate: 'JM 45 TR GP',
    make: 'Ford',
    model: 'Ranger 2.2 XLT',
    year: 2018,
    customerId: 'cus-sipho',
  },
  {
    id: 'veh-ca77',
    plate: 'CA 77 PN GP',
    make: 'Hyundai',
    model: 'i20 1.2',
    year: 2020,
    customerId: 'cus-aisha',
  },
  {
    id: 'veh-dz03',
    plate: 'DZ 03 KL GP',
    make: 'BMW',
    model: '320i',
    year: 2017,
    customerId: 'cus-johan',
  },
  {
    id: 'veh-fn61',
    plate: 'FN 61 WD GP',
    make: 'Isuzu',
    model: 'D-Max 250',
    year: 2022,
    customerId: 'cus-lerato',
  },
];

function baseJob(job: Omit<Job, 'id' | 'number' | 'services' | 'total'> & Partial<Job>): Job {
  const services = job.services ?? [job.service];
  return {
    ...job,
    id: uid('job'),
    number: job.number ?? `A1-2612-${Math.floor(100 + Math.random() * 899)}`,
    services,
    total: job.total ?? 0,
  };
}

function seedJobs(): Job[] {
  const active: Job[] = [
    baseJob({
      number: 'A1-2612-0184',
      plate: 'BC 12 XY GP',
      customer: 'Thabo Mokoena',
      phone: '082 555 0143',
      vehicle: 'Toyota Hilux 2.4 GD-6',
      year: 2021,
      customerId: 'cus-thabo',
      vehicleId: 'veh-bc12',
      service: 'Major service and brake inspection',
      services: ['Major service', 'Brake inspection', 'Safety inspection'],
      mechanic: 'Johan Smit',
      stage: 'awaiting-approval',
      createdAt: iso(52),
      updatedAt: iso(30),
      history: { 'checked-in': iso(52), diagnosis: iso(50), 'awaiting-approval': iso(31) },
      approvals: [
        {
          id: uid('appr'),
          partCode: 'BP-2214',
          description: 'Front brake pads (set)',
          quantity: 1,
          unitPrice: 125000,
          labour: 45000,
          note: 'The front brake pads are down to 2 mm. We recommend fitting new pads before the vehicle leaves the workshop.',
          status: 'pending',
          sentAt: iso(30),
        },
      ],
      photos: [
        { id: uid('ph'), at: iso(49), visibleToCustomer: true },
        { id: uid('ph'), at: iso(32), visibleToCustomer: true },
      ],
      notes: [
        {
          id: uid('note'),
          author: 'Johan Smit',
          role: 'mechanic',
          text: 'Road test done. Slight vibration from the front brakes under light braking.',
          at: iso(49),
          visibleToCustomer: true,
        },
        {
          id: uid('note'),
          author: 'Charmaine Adams',
          role: 'reception',
          text: 'Customer asked us to check the wipers as well.',
          at: iso(51),
          visibleToCustomer: true,
        },
        {
          id: uid('note'),
          author: 'Johan Smit',
          role: 'mechanic',
          text: 'Internal: front discs still within spec. Monitor at next service.',
          at: iso(48),
          visibleToCustomer: false,
        },
      ],
    }),
    baseJob({
      number: 'A1-2612-0191',
      plate: 'KT 88 LM GP',
      customer: 'Naledi Dlamini',
      phone: '071 234 8890',
      vehicle: 'Volkswagen Polo Vivo 1.4',
      year: 2019,
      customerId: 'cus-naledi',
      vehicleId: 'veh-kt88',
      service: '60 000 km service',
      services: ['Major service', 'Oil change', 'Safety inspection'],
      mechanic: 'Pieter Botha',
      stage: 'awaiting-approval',
      createdAt: iso(8),
      updatedAt: iso(3),
      history: { 'checked-in': iso(8), diagnosis: iso(6), 'awaiting-approval': iso(3) },
      approvals: [
        {
          id: uid('appr'),
          partCode: 'AB-7788',
          description: 'Front shock absorber',
          quantity: 1,
          unitPrice: 245000,
          labour: 60000,
          note: 'The left front shock absorber is leaking oil. Handling is affected, so we recommend replacing it now.',
          status: 'pending',
          sentAt: iso(3),
        },
      ],
      photos: [{ id: uid('ph'), at: iso(5), visibleToCustomer: true }],
      notes: [
        {
          id: uid('note'),
          author: 'Pieter Botha',
          role: 'mechanic',
          text: 'Service done. Left front shock absorber shows an oil leak.',
          at: iso(5),
          visibleToCustomer: true,
        },
      ],
    }),
    baseJob({
      number: 'A1-2612-0176',
      plate: 'JM 45 TR GP',
      customer: 'Sipho Nkosi',
      phone: '083 901 7723',
      vehicle: 'Ford Ranger 2.2 XLT',
      year: 2018,
      customerId: 'cus-sipho',
      vehicleId: 'veh-jm45',
      service: 'Clutch replacement',
      services: ['Clutch replacement', 'Gearbox inspection'],
      mechanic: 'Johan Smit',
      stage: 'in-repair',
      createdAt: iso(27),
      updatedAt: iso(5),
      history: {
        'checked-in': iso(27),
        diagnosis: iso(26),
        'awaiting-approval': iso(25),
        'awaiting-parts': iso(23),
        'in-repair': iso(5),
      },
      approvals: [
        {
          id: uid('appr'),
          partCode: 'CL-9920',
          description: 'Clutch kit',
          quantity: 1,
          unitPrice: 590000,
          labour: 120000,
          note: 'The clutch is slipping under load. A new clutch kit is needed.',
          status: 'approved',
          sentAt: iso(25),
          respondedAt: iso(24),
        },
      ],
      photos: [{ id: uid('ph'), at: iso(22), visibleToCustomer: true }],
      notes: [
        {
          id: uid('note'),
          author: 'Johan Smit',
          role: 'mechanic',
          text: 'Gearbox removed. Flywheel looks good, new clutch kit going in.',
          at: iso(5),
          visibleToCustomer: true,
        },
      ],
    }),
    baseJob({
      number: 'A1-2611-0158',
      plate: 'CA 77 PN GP',
      customer: 'Aisha Patel',
      phone: '076 118 4402',
      vehicle: 'Hyundai i20 1.2',
      year: 2020,
      customerId: 'cus-aisha',
      vehicleId: 'veh-ca77',
      service: 'Timing belt and water pump',
      services: ['Timing belt', 'Water pump'],
      mechanic: 'Pieter Botha',
      stage: 'ready',
      createdAt: iso(30),
      completedAt: iso(2),
      updatedAt: iso(2),
      history: {
        'checked-in': iso(30),
        diagnosis: iso(29),
        'awaiting-approval': iso(28),
        'awaiting-parts': iso(27),
        'in-repair': iso(24),
        'quality-check': iso(4),
        ready: iso(2),
      },
      approvals: [
        {
          id: uid('appr'),
          partCode: 'TM-6633',
          description: 'Timing belt kit',
          quantity: 1,
          unitPrice: 320000,
          labour: 90000,
          note: 'The timing belt is due for replacement at this service interval.',
          status: 'approved',
          sentAt: iso(28),
          respondedAt: iso(27),
        },
      ],
      photos: [
        { id: uid('ph'), at: iso(25), visibleToCustomer: true },
        { id: uid('ph'), at: iso(3), visibleToCustomer: true },
      ],
      notes: [
        {
          id: uid('note'),
          author: 'Pieter Botha',
          role: 'mechanic',
          text: 'Quality check passed. Ready for collection at reception.',
          at: iso(2),
          visibleToCustomer: true,
        },
      ],
    }),
    baseJob({
      number: 'A1-2612-0195',
      plate: 'DZ 03 KL GP',
      customer: 'Johan van der Merwe',
      phone: '082 447 1190',
      vehicle: 'BMW 320i',
      year: 2017,
      customerId: 'cus-johan',
      vehicleId: 'veh-dz03',
      service: 'Engine warning light diagnosis',
      services: ['Diagnostic check'],
      mechanic: 'Johan Smit',
      stage: 'diagnosis',
      createdAt: iso(4),
      updatedAt: iso(1),
      history: { 'checked-in': iso(4), diagnosis: iso(1) },
      approvals: [],
      photos: [{ id: uid('ph'), at: iso(2), visibleToCustomer: true }],
      notes: [
        {
          id: uid('note'),
          author: 'Johan Smit',
          role: 'mechanic',
          text: 'Warning light traced to a lean fuel mixture. Testing the intake system next.',
          at: iso(1),
          visibleToCustomer: true,
        },
      ],
    }),
    baseJob({
      number: 'A1-2612-0188',
      plate: 'FN 61 WD GP',
      customer: 'Lerato Mahlangu',
      phone: '079 662 8841',
      vehicle: 'Isuzu D-Max 250',
      year: 2022,
      customerId: 'cus-lerato',
      vehicleId: 'veh-fn61',
      service: '90 000 km service',
      services: ['Major service', 'Oil change', 'Brake inspection'],
      mechanic: 'Pieter Botha',
      stage: 'quality-check',
      createdAt: iso(11),
      updatedAt: iso(1),
      history: {
        'checked-in': iso(11),
        diagnosis: iso(10),
        'awaiting-approval': iso(9),
        'awaiting-parts': iso(8),
        'in-repair': iso(4),
        'quality-check': iso(1),
      },
      approvals: [
        {
          id: uid('appr'),
          partCode: 'BT-5521',
          description: 'Battery 12V 65Ah',
          quantity: 1,
          unitPrice: 189000,
          labour: 15000,
          note: 'The battery failed the load test. We recommend a new battery.',
          status: 'approved',
          sentAt: iso(9),
          respondedAt: iso(8),
        },
      ],
      photos: [{ id: uid('ph'), at: iso(7), visibleToCustomer: true }],
      notes: [],
    }),
  ];

  const history: Job[] = [
    baseJob({
      number: 'A1-2609-0078',
      plate: 'BC 12 XY GP',
      customer: 'Thabo Mokoena',
      phone: '082 555 0143',
      vehicle: 'Toyota Hilux 2.4 GD-6',
      year: 2021,
      customerId: 'cus-thabo',
      vehicleId: 'veh-bc12',
      service: 'Brake overhaul',
      services: ['Brake overhaul', 'Brake fluid flush'],
      mechanic: 'Johan Smit',
      stage: 'collected',
      createdAt: iso(1536),
      completedAt: iso(1512),
      collectedAt: iso(1500),
      updatedAt: iso(1500),
      history: {
        'checked-in': iso(1536),
        diagnosis: iso(1530),
        'awaiting-approval': iso(1520),
        'awaiting-parts': iso(1518),
        'in-repair': iso(1514),
        'quality-check': iso(1512),
        ready: iso(1512),
        collected: iso(1500),
      },
      approvals: [
        {
          id: uid('appr'),
          partCode: 'BP-2214',
          description: 'Front brake pads (set)',
          quantity: 1,
          unitPrice: 125000,
          labour: 45000,
          note: 'Front pads were worn. Replaced with new pads and machined the discs.',
          status: 'approved',
          sentAt: iso(1520),
          respondedAt: iso(1519),
        },
      ],
      photos: [
        { id: uid('ph'), at: iso(1528), visibleToCustomer: true },
        { id: uid('ph'), at: iso(1502), visibleToCustomer: false },
      ],
      notes: [
        {
          id: uid('note'),
          author: 'Johan Smit',
          role: 'mechanic',
          text: 'Brake test passed. Pedal feel is firm.',
          at: iso(1502),
          visibleToCustomer: true,
        },
        {
          id: uid('note'),
          author: 'Johan Smit',
          role: 'mechanic',
          text: 'Internal: rear discs 60 percent worn, recheck in 10 000 km.',
          at: iso(1501),
          visibleToCustomer: false,
        },
      ],
      total: 170000,
    }),
    baseJob({
      number: 'A1-2607-0041',
      plate: 'BC 12 XY GP',
      customer: 'Thabo Mokoena',
      phone: '082 555 0143',
      vehicle: 'Toyota Hilux 2.4 GD-6',
      year: 2021,
      customerId: 'cus-thabo',
      vehicleId: 'veh-bc12',
      service: 'Minor service',
      services: ['Minor service', 'Oil change', 'Oil filter'],
      mechanic: 'Pieter Botha',
      stage: 'collected',
      createdAt: iso(3648),
      completedAt: iso(3624),
      collectedAt: iso(3600),
      updatedAt: iso(3600),
      history: {
        'checked-in': iso(3648),
        diagnosis: iso(3640),
        'awaiting-approval': iso(3632),
        'in-repair': iso(3628),
        'quality-check': iso(3624),
        ready: iso(3624),
        collected: iso(3600),
      },
      approvals: [
        {
          id: uid('appr'),
          partCode: 'AR-1102',
          description: 'Oil filter',
          quantity: 1,
          unitPrice: 18500,
          labour: 95000,
          note: 'Oil and filter change due at the service interval.',
          status: 'approved',
          sentAt: iso(3632),
          respondedAt: iso(3631),
        },
      ],
      photos: [{ id: uid('ph'), at: iso(3626), visibleToCustomer: true }],
      notes: [
        {
          id: uid('note'),
          author: 'Pieter Botha',
          role: 'mechanic',
          text: 'Service complete. All levels topped up.',
          at: iso(3624),
          visibleToCustomer: true,
        },
      ],
      total: 113500,
    }),
    baseJob({
      number: 'A1-2611-0166',
      plate: 'KT 88 LM GP',
      customer: 'Naledi Dlamini',
      phone: '071 234 8890',
      vehicle: 'Volkswagen Polo Vivo 1.4',
      year: 2019,
      customerId: 'cus-naledi',
      vehicleId: 'veh-kt88',
      service: 'Front brake pads',
      services: ['Brake repair'],
      mechanic: 'Pieter Botha',
      stage: 'collected',
      createdAt: iso(1104),
      completedAt: iso(1080),
      collectedAt: iso(1056),
      updatedAt: iso(1056),
      history: {
        'checked-in': iso(1104),
        diagnosis: iso(1096),
        'awaiting-approval': iso(1090),
        'in-repair': iso(1084),
        'quality-check': iso(1080),
        ready: iso(1080),
        collected: iso(1056),
      },
      approvals: [
        {
          id: uid('appr'),
          partCode: 'BP-2214',
          description: 'Front brake pads (set)',
          quantity: 1,
          unitPrice: 125000,
          labour: 40000,
          note: 'Front pads below minimum thickness.',
          status: 'approved',
          sentAt: iso(1090),
          respondedAt: iso(1089),
        },
      ],
      photos: [{ id: uid('ph'), at: iso(1086), visibleToCustomer: true }],
      notes: [],
      total: 165000,
    }),
  ];

  return [...active, ...history];
}

const PARTS: Part[] = [
  { code: 'BP-2214', description: 'Front brake pads (set)', price: 125000, category: 'Brakes', active: true, updatedAt: iso(600) },
  { code: 'AR-1102', description: 'Oil filter', price: 18500, category: 'Filters', active: true, updatedAt: iso(620) },
  { code: 'WB-3301', description: 'Wiper blades (pair)', price: 32000, category: 'Accessories', active: true, updatedAt: iso(700) },
  { code: 'AC-4408', description: 'Aircon cabin filter', price: 41000, category: 'Filters', active: true, updatedAt: iso(720) },
  { code: 'AB-7788', description: 'Front shock absorber', price: 245000, category: 'Suspension', active: true, updatedAt: iso(500) },
  { code: 'CL-9920', description: 'Clutch kit', price: 590000, category: 'Drivetrain', active: true, updatedAt: iso(900) },
  { code: 'BT-5521', description: 'Battery 12V 65Ah', price: 189000, category: 'Electrical', active: true, updatedAt: iso(450) },
  { code: 'TM-6633', description: 'Timing belt kit', price: 320000, category: 'Engine', active: true, updatedAt: iso(1000) },
  { code: 'OF-1109', description: 'Oil filter (diesel)', price: 22000, category: 'Filters', active: true, updatedAt: iso(380) },
  { code: 'SP-4402', description: 'Spark plug (each)', price: 9500, category: 'Engine', active: true, updatedAt: iso(390) },
  { code: 'RB-8810', description: 'Rear brake shoes', price: 98000, category: 'Brakes', active: false, updatedAt: iso(1200) },
  { code: 'AF-3302', description: 'Air filter', price: 26000, category: 'Filters', active: true, updatedAt: iso(410) },
];

const STAFF: StaffUser[] = [
  { id: 'usr-annelie', name: 'Annelie du Toit', email: 'annelie@a1carservice.co.za', role: 'owner', active: true },
  { id: 'usr-mark', name: 'Mark Pillay', email: 'mark@a1carservice.co.za', role: 'admin', active: true },
  { id: 'usr-charmaine', name: 'Charmaine Adams', email: 'charmaine@a1carservice.co.za', role: 'reception', active: true },
  { id: 'usr-johan', name: 'Johan Smit', email: 'johan@a1carservice.co.za', role: 'mechanic', active: true },
  { id: 'usr-pieter', name: 'Pieter Botha', email: 'pieter@a1carservice.co.za', role: 'mechanic', active: false },
];

function seedBookings(): Booking[] {
  const bookings: Booking[] = [];

  const push = (
    entry: Pick<Booking, 'plate' | 'customer' | 'phone' | 'vehicle' | 'serviceType' | 'date' | 'status'> &
      Partial<Booking>,
  ) => {
    bookings.push({
      id: uid('bk'),
      number: `B-2612-${String(bookings.length + 1).padStart(2, '0')}`,
      notes: '',
      createdAt: iso(12),
      updatedAt: iso(12),
      ...entry,
    });
  };

  const fullDayCars = [
    ['BV 41 QM GP', 'Pieter Nel', 'Toyota Corolla Quest', 'Minor service'],
    ['HG 09 ZR GP', 'Rene Botha', 'Ford Figo', 'Brake repair'],
    ['MN 72 CT GP', 'Zanele Khumalo', 'Suzuki Swift', 'Major service'],
    ['PL 33 VK GP', 'Andre Pretorius', 'VW Golf 7', 'Diagnostic check'],
    ['RT 18 BD GP', 'Fatima Ismail', 'Honda Ballade', 'Aircon service'],
    ['SW 65 NJ GP', 'Tshepo Mabaso', 'Nissan NP200', 'Minor service'],
    ['TX 84 HM GP', 'Elsa van Wyk', 'Kia Picanto', 'Tyre fitment'],
    ['VZ 27 LF GP', 'Mpho Sithole', 'Renault Kwid', 'Major service'],
    ['WD 90 PS GP', 'Chris Erasmus', 'Mazda CX-5', 'Brake repair'],
    ['XK 55 GB GP', 'Lindiwe Zulu', 'Hyundai Accent', 'Minor service'],
  ] as const;

  fullDayCars.forEach(([plate, customer, vehicle, serviceType]) => {
    push({
      plate,
      customer,
      phone: '082 000 0000',
      vehicle,
      serviceType,
      date: day(2),
      status: 'confirmed',
    });
  });

  push({
    plate: 'KT 88 LM GP',
    customer: 'Naledi Dlamini',
    phone: '071 234 8890',
    vehicle: 'Volkswagen Polo Vivo 1.4',
    serviceType: 'Brake repair',
    date: day(5),
    status: 'confirmed',
  });

  push({
    plate: 'BC 12 XY GP',
    customer: 'Thabo Mokoena',
    phone: '082 555 0143',
    vehicle: 'Toyota Hilux 2.4 GD-6',
    serviceType: 'Major service',
    date: day(3),
    status: 'pending',
    notes: 'Please check the aircon smell as well.',
  });

  push({
    plate: 'CA 77 PN GP',
    customer: 'Aisha Patel',
    phone: '076 118 4402',
    vehicle: 'Hyundai i20 1.2',
    serviceType: 'Minor service',
    date: day(4),
    status: 'cancelled',
  });

  push({
    plate: 'CA 77 PN GP',
    customer: 'Aisha Patel',
    phone: '076 118 4402',
    vehicle: 'Hyundai i20 1.2',
    serviceType: 'Timing belt',
    date: day(7),
    status: 'declined',
    notes: 'I need the car before the weekend.',
    staffNote: 'We are fully booked on that day. Please pick another date.',
  });

  push({
    plate: 'FN 61 WD GP',
    customer: 'Lerato Mahlangu',
    phone: '079 662 8841',
    vehicle: 'Isuzu D-Max 250',
    serviceType: 'Major service',
    date: day(9),
    status: 'pending',
    suggestedDate: day(11),
    staffNote: 'We have a parts delay on that week. The 20th suits us better.',
  });

  const overrideDay = day(12);
  ['GK 22 MB GP', 'HN 71 PL GP', 'JV 38 RS GP', 'KW 05 TD GP'].forEach(
    ([plate, customer, vehicle, serviceType]) => {
      push({
        plate,
        customer,
        vehicle,
        serviceType,
        phone: '083 000 0000',
        date: overrideDay,
        status: 'confirmed',
      });
    },
  );

  return bookings;
}

export function seedData(): SeedData {
  return {
    jobs: seedJobs(),
    bookings: seedBookings(),
    parts: PARTS.map((part) => ({ ...part })),
    customers: CUSTOMERS.map((customer) => ({ ...customer })),
    vehicles: VEHICLES.map((vehicle) => ({ ...vehicle })),
    staff: STAFF.map((user) => ({ ...user })),
    settings: { defaultDailyCapacity: 10 },
    overrides: [
      { date: day(12), capacity: 4 },
      { date: day(6), capacity: 3 },
    ],
  };
}
