
import {
  PrismaClient,
  Role,
  Gender,
  Status,
} from "@prisma/client";

import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

// ==========================================
// 1. SEEDER ADMIN
// ==========================================

async function seedAdmin() {
  console.log("\n🌱 Memulai seeder Admin...");

  const adminEmail = "admin@gym88.com";
  const adminPasswordPlain = "AdminGym88!";

  const hashedPassword = await bcrypt.hash(
    adminPasswordPlain,
    10
  );

  const admin = await prisma.user.upsert({
    where: {
      email: adminEmail,
    },
    update: {
      role: Role.ADMIN,
    },
    create: {
      email: adminEmail,
      password: hashedPassword,
      role: Role.ADMIN,
    },
  });

  console.log("✅ Akun Admin berhasil diproses!");
  console.log(`   Email    : ${adminEmail}`);
  console.log(`   Password : ${adminPasswordPlain}`);
  console.log(`   User ID  : ${admin.id}`);
}


// 2. SEEDER 50 MEMBER
// ==========================================

// async function seedMembers() {
//   console.log("\n🌱 Memulai seeder 50 Member...");

//   const memberData = [
//     ["Andi Saputra", "081234560001", Gender.MALE],
//     ["Siti Rahmawati", "081234560002", Gender.FEMALE],
//     ["Budi Santoso", "081234560003", Gender.MALE],
//     ["Dewi Anggraini", "081234560004", Gender.FEMALE],
//     ["Rizky Pratama", "081234560005", Gender.MALE],
//     ["Nadia Putri", "081234560006", Gender.FEMALE],
//     ["Fajar Ramadhan", "081234560007", Gender.MALE],
//     ["Maya Sari", "081234560008", Gender.FEMALE],
//     ["Dimas Setiawan", "081234560009", Gender.MALE],
//     ["Putri Amelia", "081234560010", Gender.FEMALE],
//     ["Agus Firmansyah", "081234560011", Gender.MALE],
//     ["Rina Oktaviani", "081234560012", Gender.FEMALE],
//     ["Arif Hidayat", "081234560013", Gender.MALE],
//     ["Lina Marlina", "081234560014", Gender.FEMALE],
//     ["Yoga Pratama", "081234560015", Gender.MALE],
//     ["Fitri Handayani", "081234560016", Gender.FEMALE],
//     ["Ilham Maulana", "081234560017", Gender.MALE],
//     ["Ayu Lestari", "081234560018", Gender.FEMALE],
//     ["Rian Kurniawan", "081234560019", Gender.MALE],
//     ["Indah Permata", "081234560020", Gender.FEMALE],
//     ["Wahyu Setiawan", "081234560021", Gender.MALE],
//     ["Nurul Aisyah", "081234560022", Gender.FEMALE],
//     ["Rudi Hartono", "081234560023", Gender.MALE],
//     ["Melati Puspita", "081234560024", Gender.FEMALE],
//     ["Hendra Gunawan", "081234560025", Gender.MALE],
//     ["Citra Dewi", "081234560026", Gender.FEMALE],
//     ["Bayu Saputra", "081234560027", Gender.MALE],
//     ["Vina Aprilia", "081234560028", Gender.FEMALE],
//     ["Reza Fahlevi", "081234560029", Gender.MALE],
//     ["Anisa Fitriani", "081234560030", Gender.FEMALE],
//     ["Doni Irawan", "081234560031", Gender.MALE],
//     ["Elsa Maharani", "081234560032", Gender.FEMALE],
//     ["Gilang Ramadhan", "081234560033", Gender.MALE],
//     ["Riska Amelia", "081234560034", Gender.FEMALE],
//     ["Taufik Hidayat", "081234560035", Gender.MALE],
//     ["Salsa Nabila", "081234560036", Gender.FEMALE],
//     ["Farhan Akbar", "081234560037", Gender.MALE],
//     ["Desi Anggraini", "081234560038", Gender.FEMALE],
//     ["Aditya Nugraha", "081234560039", Gender.MALE],
//     ["Wulan Sari", "081234560040", Gender.FEMALE],
//     ["Rangga Firmansyah", "081234560041", Gender.MALE],
//     ["Tiara Anjani", "081234560042", Gender.FEMALE],
//     ["Muhammad Ikhsan", "081234560043", Gender.MALE],
//     ["Febrianti Putri", "081234560044", Gender.FEMALE],
//     ["Eko Prasetyo", "081234560045", Gender.MALE],
//     ["Kartika Sari", "081234560046", Gender.FEMALE],
//     ["Aldo Pratama", "081234560047", Gender.MALE],
//     ["Novi Yuliana", "081234560048", Gender.FEMALE],
//     ["Rifki Maulana", "081234560049", Gender.MALE],
//     ["Rahmawati", "081234560050", Gender.FEMALE],
//   ] as const;

//   const hashedPassword = await bcrypt.hash(
//     "member123",
//     10
//   );

//   for (let i = 0; i < memberData.length; i++) {
//     const [name, phone, gender] = memberData[i];

//     const number = String(i + 1).padStart(3, "0");
//     const email = `member${number}@gym88.com`;

//     const joinedDate = new Date();
//     joinedDate.setDate(
//       joinedDate.getDate() - (i * 5 + 10)
//     );

//     // Pembagian status member
//     const status =
//       i < 30
//         ? Status.ACTIVE
//         : i < 40
//         ? Status.INACTIVE
//         : Status.PENDING;

//     await prisma.user.upsert({
//       where: {
//         email,
//       },
//       update: {
//         role: Role.MEMBER,
//       },
//       create: {
//         email,
//         password: hashedPassword,
//         role: Role.MEMBER,

//         profile: {
//           create: {
//             memberCode: `GYM88-${number}`,
//             name,
//             phone,
//             gender,
//             joinedDate,
//             status,
//           },
//         },
//       },
//     });
//   }

//   console.log("✅ 50 data Member berhasil diproses!");
// }

// ==========================================
// 3. MAIN SEEDER
// ==========================================

async function main() {
  console.log("====================================");
  console.log("       GYM 88 DATABASE SEEDER       ");
  console.log("====================================");

  await seedAdmin();
  // await seedMembers();

  console.log("\n====================================");
  console.log("🎉 SEMUA SEEDER BERHASIL DIJALANKAN!");
  console.log("====================================");
}

// ==========================================
// EXECUTION
// ==========================================

main()
  .catch((e) => {
    console.error("\n❌ Terjadi kesalahan saat seeding:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
