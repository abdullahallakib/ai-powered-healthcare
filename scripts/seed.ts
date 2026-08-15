import { config } from "dotenv";
config({ path: ".env.local" });
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { User } from "../lib/models/User";
import { DoctorProfile } from "../lib/models/DoctorProfile";
import { PatientProfile } from "../lib/models/PatientProfile";
import { Specialization } from "../lib/models/Specialization";
import { Appointment } from "../lib/models/Appointment";
import { ROLES, type ConsultationMode, type Gender } from "../lib/constants";
import { slugify } from "../lib/utils-server";
import type { HydratedDocument } from "mongoose";
import type { IDoctorProfile } from "../lib/models/DoctorProfile";

const MONGODB_URI = process.env.MONGODB_URI as string;

if (!MONGODB_URI) {
  throw new Error("Missing MONGODB_URI environment variable");
}

const SPECIALIZATIONS = [
  { name: "Cardiology", description: "Heart and cardiovascular system care", icon: "Heart" },
  { name: "Dermatology", description: "Skin, hair, and nail conditions", icon: "Sparkles" },
  { name: "Pediatrics", description: "Medical care for infants, children, and teens", icon: "Baby" },
  { name: "Orthopedics", description: "Bones, joints, and musculoskeletal system", icon: "Bone" },
  { name: "General Medicine", description: "Primary and preventive care for adults", icon: "Stethoscope" },
];

const DOCTORS = [
  { name: "Sarah Mitchell", spec: "Cardiology", city: "New York", fee: 150, exp: 12, mode: "BOTH" },
  { name: "James Carter", spec: "Cardiology", city: "Boston", fee: 180, exp: 18, mode: "IN_PERSON" },
  { name: "Aisha Khan", spec: "Dermatology", city: "New York", fee: 120, exp: 8, mode: "ONLINE" },
  { name: "Michael Chen", spec: "Dermatology", city: "San Francisco", fee: 140, exp: 10, mode: "BOTH" },
  { name: "Emily Rodriguez", spec: "Pediatrics", city: "Chicago", fee: 100, exp: 15, mode: "IN_PERSON" },
  { name: "David Okafor", spec: "Pediatrics", city: "New York", fee: 110, exp: 9, mode: "BOTH" },
  { name: "Laura Bennett", spec: "Orthopedics", city: "Boston", fee: 200, exp: 20, mode: "IN_PERSON" },
  { name: "Robert Nguyen", spec: "Orthopedics", city: "San Francisco", fee: 190, exp: 14, mode: "BOTH" },
  { name: "Olivia Martins", spec: "General Medicine", city: "Chicago", fee: 80, exp: 6, mode: "ONLINE" },
  { name: "Daniel Osei", spec: "General Medicine", city: "New York", fee: 90, exp: 11, mode: "BOTH" },
];

const PATIENTS = [
  { name: "John Doe", city: "New York" },
  { name: "Maria Garcia", city: "Boston" },
  { name: "Tom Wilson", city: "Chicago" },
  { name: "Priya Patel", city: "San Francisco" },
  { name: "Chris Anderson", city: "New York" },
];

async function seed() {
  await mongoose.connect(MONGODB_URI);
  console.log("Connected to MongoDB");

  await Promise.all([
    User.deleteMany({}),
    DoctorProfile.deleteMany({}),
    PatientProfile.deleteMany({}),
    Specialization.deleteMany({}),
    Appointment.deleteMany({}),
  ]);
  console.log("Cleared existing data");

  const password = await bcrypt.hash("Password123!", 12);

  await User.create({
    name: "Admin User",
    email: "admin@vitalis.dev",
    password,
    role: ROLES.ADMIN,
  });

  const specializations = await Specialization.insertMany(
    SPECIALIZATIONS.map((s) => ({ ...s, slug: slugify(s.name) })),
  );
  const specByName = new Map(specializations.map((s) => [s.name, s]));

  const doctorDocs: HydratedDocument<IDoctorProfile>[] = [];
  for (const d of DOCTORS) {
    const user = await User.create({
      name: d.name,
      email: `${slugify(d.name)}@vitalis.dev`,
      password,
      role: ROLES.DOCTOR,
      phone: "+1-555-0100",
    });

    const doctor = await DoctorProfile.create({
      userId: user._id,
      slug: slugify(d.name),
      specialization: specByName.get(d.spec)!._id,
      qualifications: ["MBBS", `MD (${d.spec})`],
      experience: d.exp,
      bio: `Dr. ${d.name} is a board-certified ${d.spec.toLowerCase()} specialist with ${d.exp} years of experience, dedicated to providing compassionate, evidence-based care.`,
      consultationFee: d.fee,
      clinicName: `${d.name.split(" ")[0]}'s ${d.spec} Clinic`,
      clinicAddress: `${100 + Math.floor(Math.random() * 900)} Main St, ${d.city}`,
      city: d.city,
      consultationMode: d.mode as ConsultationMode,
      verificationStatus: "VERIFIED",
      rating: Number((3.8 + Math.random() * 1.2).toFixed(1)),
      ratingCount: Math.floor(20 + Math.random() * 180),
    });

    doctorDocs.push(doctor);
  }
  console.log(`Created ${doctorDocs.length} doctors`);

  const patientUsers = [];
  for (const p of PATIENTS) {
    const user = await User.create({
      name: p.name,
      email: `${slugify(p.name)}@vitalis.dev`,
      password,
      role: ROLES.PATIENT,
      phone: "+1-555-0199",
    });

    await PatientProfile.create({
      userId: user._id,
      gender: (["MALE", "FEMALE", "OTHER"] as const)[Math.floor(Math.random() * 3)] as Gender,
      bloodGroup: "O+",
      emergencyContact: { name: "Emergency Contact", phone: "+1-555-0111", relation: "Spouse" },
    });

    patientUsers.push(user);
  }
  console.log(`Created ${patientUsers.length} patients`);

  const reasons = [
    "Annual checkup",
    "Persistent headaches",
    "Follow-up consultation",
    "Skin rash evaluation",
    "Joint pain assessment",
    "General wellness visit",
  ];
  const statuses = ["PENDING", "CONFIRMED", "COMPLETED", "CANCELLED"] as const;

  let appointmentCount = 0;
  for (let i = 0; i < 15; i++) {
    const patient = patientUsers[i % patientUsers.length];
    const doctor = doctorDocs[i % doctorDocs.length];
    const dayOffset = Math.floor(Math.random() * 20) - 10;
    const date = new Date();
    date.setDate(date.getDate() + dayOffset);
    date.setHours(0, 0, 0, 0);

    const hour = 9 + Math.floor(Math.random() * 7);
    const startTime = `${String(hour).padStart(2, "0")}:00`;
    const endTime = `${String(hour).padStart(2, "0")}:30`;

    await Appointment.create({
      patientId: patient._id,
      doctorId: doctor._id,
      date,
      startTime,
      endTime,
      status: dayOffset < 0 ? "COMPLETED" : statuses[Math.floor(Math.random() * statuses.length)],
      reason: reasons[Math.floor(Math.random() * reasons.length)],
    });
    appointmentCount++;
  }
  console.log(`Created ${appointmentCount} appointments`);

  console.log("\nSeed complete.");
  console.log(`Admin login:   admin@vitalis.dev / Password123!`);
  console.log(`Doctor login:  ${slugify(DOCTORS[0].name)}@vitalis.dev / Password123!`);
  console.log(`Patient login: ${slugify(PATIENTS[0].name)}@vitalis.dev / Password123!`);

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
